"use client";

import { resolveImageUrl } from "@/helpers/config/envConfig";

/** Text the mobile apps put on a message that is only a photo; hidden when the photo itself is shown. */
const PHOTO_ONLY_TEXT = "Photo";

/** Message text to show: empty when the message is just a photo. */
export const messageText = (text: string | undefined, attachments: string[] | undefined) =>
  attachments?.length && text?.trim() === PHOTO_ONLY_TEXT ? "" : (text ?? "");

/** Photos attached to a chat message, each opening full size in a new tab. */
export default function MessageAttachments({ attachments }: { attachments?: string[] }) {
  if (!attachments?.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((path, i) => {
        const url = resolveImageUrl(path);
        return (
          <a key={`${path}-${i}`} href={url} target="_blank" rel="noopener noreferrer" className="block">
            {/* eslint-disable-next-line @next/next/no-img-element -- server-hosted photo of any size */}
            <img src={url} alt={`Photo ${i + 1}`} className="w-40 h-40 max-w-full object-cover rounded-xl border border-black/5" />
          </a>
        );
      })}
    </div>
  );
}
