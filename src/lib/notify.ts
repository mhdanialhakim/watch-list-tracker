import { toast } from "sonner";

/*
 * App-wide feedback messages. Use these instead of calling `toast` directly so durations and
 * styling stay consistent. Client-side only (call from Client Components / event handlers);
 * the <Toaster /> that renders them is mounted once in the root layout.
 *
 *   notify.success("Added to your watch list", "“Frieren” is on your list.");
 *   notify.error("Couldn't save", result.error);
 */
export const notify = {
  success(title: string, description?: string) {
    toast.success(title, { description, duration: 4000 });
  },
  /** Errors stay longer and get a close button, so there's time to read them. */
  error(title: string, description?: string) {
    toast.error(title, { description, duration: 7000, closeButton: true });
  },
};
