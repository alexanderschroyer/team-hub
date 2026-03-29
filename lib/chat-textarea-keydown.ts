import type { KeyboardEvent } from "react";

export function onChatTextareaKeyDown(
  e: KeyboardEvent<HTMLTextAreaElement>,
  send: () => void | Promise<void>,
) {
  if (e.key !== "Enter" || e.shiftKey) return;
  if (e.nativeEvent.isComposing) return;
  e.preventDefault();
  void send();
}
