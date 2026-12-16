# Helpers for reviewing AI-generated changes in a normal Git diff UI.
# Source this file from your ~/.bashrc.
#
# The review branch for branch B is "review__B", so the review branch name
# alone records where review_done returns to, and each worktree can review
# its own branch concurrently.

_review_helper_prefix="review__"

review_start() {
  local commit_message="${1:-snapshot}"
  if ! git rev-parse --git-dir >/dev/null 2>&1; then
    echo "review_start: not inside a git repository."
    return 1
  fi

  local original_branch
  original_branch=$(git branch --show-current)
  if [ -z "$original_branch" ]; then
    echo "review_start: unable to determine current branch (detached HEAD?)."
    return 1
  fi

  if [[ "$original_branch" == "$_review_helper_prefix"* ]]; then
    echo "review_start: already reviewing on '$original_branch'. Run review_done first."
    return 1
  fi

  local review_branch="$_review_helper_prefix$original_branch"
  if git show-ref --quiet --verify "refs/heads/$review_branch"; then
    echo "review_start: branch '$review_branch' already exists (abandoned review?). Delete it first."
    return 1
  fi

  local tracked_changes
  tracked_changes=$(git status --porcelain --untracked-files=no)
  if [ -z "$tracked_changes" ]; then
    echo "review_start: no tracked changes to commit. Stage edits first."
    return 1
  fi

  echo "review_start: committing tracked changes on '$original_branch'..."
  if ! git commit -am "$commit_message"; then
    echo "review_start: git commit failed."
    return 1
  fi

  if ! git switch -c "$review_branch"; then
    echo "review_start: failed to create review branch '$review_branch'."
    return 1
  fi

  if ! git reset --mixed -N HEAD~; then
    echo "review_start: git reset failed; aborting."
    return 1
  fi

  echo "review_start: review branch '$review_branch' ready."
  echo "review_start: leave inline comments, then run review_done when finished."
}

review_done() {
  local review_commit_msg="${1:-review feedback}"
  if ! git rev-parse --git-dir >/dev/null 2>&1; then
    echo "review_done: not inside a git repository."
    return 1
  fi

  local review_branch
  review_branch=$(git branch --show-current)
  if [[ "$review_branch" != "$_review_helper_prefix"* ]]; then
    echo "review_done: '$review_branch' is not a review branch (expected prefix '$_review_helper_prefix')."
    return 1
  fi

  local original_branch="${review_branch#"$_review_helper_prefix"}"
  if ! git show-ref --quiet --verify "refs/heads/$original_branch"; then
    echo "review_done: original branch '$original_branch' does not exist."
    return 1
  fi

  # A soft reset keeps the review's index, which knows every path of the
  # change and every file the reviewer added or renamed. A mixed reset
  # would leave those that the original branch lacks untracked, and the
  # commit below would drop them.
  if ! git reset --soft "$original_branch"; then
    echo "review_done: git reset to '$original_branch' failed."
    return 1
  fi

  if ! git add --update :/; then
    echo "review_done: git add failed."
    return 1
  fi

  if ! git switch "$original_branch"; then
    echo "review_done: unable to switch to '$original_branch'."
    return 1
  fi

  local untracked_files
  untracked_files=$(git ls-files --others --exclude-standard --full-name :/)
  if [ -n "$untracked_files" ]; then
    echo "review_done: untracked files are left out of the review commit:"
    echo "$untracked_files" | sed 's/^/  /'
  fi

  if git diff --cached --quiet; then
    echo "review_done: no tracked review feedback to commit."
  else
    # The review branch is deleted only after the commit. If it were deleted
    # first and the commit failed, the next review_start would commit the
    # reviewer's edits as the agent's changes.
    if ! git commit -m "$review_commit_msg"; then
      echo "review_done: failed to commit review feedback. It is staged on '$original_branch'."
      echo "review_done: fix the cause, run 'git commit', then 'git branch -d $review_branch'."
      return 1
    fi

    local review_commit
    review_commit=$(git rev-parse HEAD)
    local tmux_note=""
    if [ -n "$TMUX" ] && tmux set-buffer -- "$review_commit"; then
      tmux_note=" (copied to tmux paste buffer)"
    fi
    echo "review_done: committed on '$original_branch' as $review_commit$tmux_note"
  fi

  if ! git branch -d "$review_branch"; then
    echo "review_done: failed to delete review branch '$review_branch'."
    return 1
  fi
}
