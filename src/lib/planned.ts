import { toast } from "sonner";

// A control for something planned but not built: it still answers a click,
// with one consistent message, so testers know it's coming rather than broken.
// `detail`: what it will do, in a sentence.
export function planned(what: string, detail?: string) {
  toast(`${what}: planned`, {
    description: detail
      ? `${detail} Not in this prototype yet.`
      : "Not in this prototype yet.",
  });
}
