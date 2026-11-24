export function closeMemberDialog(dialog: HTMLDialogElement | null) {
  if (!dialog?.open || dialog.hasAttribute("data-closing")) return;

  dialog.setAttribute("data-closing", "");
  const animations = dialog.getAnimations?.() ?? [];
  const finish = () => {
    dialog.close();
    dialog.removeAttribute("data-closing");
  };

  if (!animations.length) {
    finish();
    return;
  }

  void Promise.allSettled(animations.map((animation) => animation.finished)).then(finish);
}
