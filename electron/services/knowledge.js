import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { fuzzyIncludes } from "./utils.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const featureKnowledgeBase = [
  {
    keywords: ["shortcut", "key", "hotkey", "keyboard"],
    response:
      "Here are the supported keyboard shortcuts:\n- F2: Focus Quantity Input\n- F3: Clear Cart\n- F4: Remove Last Item\n- F6: New Sale (Clear Cart)\n- F8: Focus Cart Table\n- F10: Logout\n- Alt+P: Pay / Save Bill\n- Alt+H: Hold Sale\n- Alt+V: View Held Sales\n- Shift+D: Delete Selected Row\n- Esc: Clear Search / Close Modals",
  },
  {
    keywords: ["hold", "held", "resume", "pause"],
    response:
      "You can Hold a sale by pressing 'Alt+H' during billing. To view and resume held sales later, press 'Alt+V'.",
  },
  {
    keywords: ["sync", "offline", "background", "internet", "online"],
    response:
      "The POS is offline-first! Bills are saved locally and automatically sync in the background when the internet is back. You can also manually trigger syncs for Items, Stock, Schemes, and Branches from the Sync Dashboard.",
  },
  {
    keywords: ["export", "backup", "download", "csv", "excel", "secure"],
    response:
      "You can export a secure, encrypted backup of your data from the Sync Dashboard using the 'Secure Backup' button. You can also export Stocks and Schemes to CSV.",
  },
  {
    keywords: ["shift", "terminal", "session", "open", "close", "cash"],
    response:
      "Shift management lets you open a terminal session with an 'opening amount' and close it with a 'closing amount'. This syncs automatically with the server.",
  },
  {
    keywords: ["print", "receipt", "printer", "thermal", "reprint"],
    response:
      "The POS supports high-speed ESC/POS thermal printing. Receipts print automatically when you save a bill. To reprint a bill, go to the Sync Dashboard, select the bill, and click the Reprint icon.",
    image: "print_bill.png",
  },
  {
    keywords: ["b2b", "wholesale", "gst", "company"],
    response:
      "You can create B2B (wholesale) bills by entering the customer's GSTIN and Company Name during checkout. The system automatically handles IGST or CGST/SGST based on the tax region.",
  },
  {
    keywords: ["stock", "inventory", "item master"],
    response:
      "Stock, Items, and Schemes are downloaded automatically from the server. You can view your current stock in the Sync Dashboard under the 'Stocks' tab.",
  },
  {
    keywords: ["login", "offline login", "cache"],
    response:
      "Once you log in while online, your credentials are securely cached. You can log in later even if there is no internet connection.",
  },
  {
    keywords: ["power", "battery", "sleep", "protection"],
    response:
      "The POS has built-in Power Protection to prevent the system from sleeping during active billing or syncing. You can manage this from the system tray icon.",
  },
  {
    keywords: ["clear", "reset", "wipe", "delete data"],
    response:
      "You can reset the local database (wiping transactions and logs) from the Login screen footer, or by asking your admin to trigger a Secure Export before resetting.",
  },
];

export function handleKnowledgeBase(text) {
  for (const feature of featureKnowledgeBase) {
    if (feature.keywords.some((keyword) => fuzzyIncludes(text, keyword, 1))) {
      if (feature.image) {
        try {
          const imagePath = path.join(
            __dirname,
            "../..",
            "botImages",
            feature.image,
          );
          if (fs.existsSync(imagePath)) {
            const imageBuffer = fs.readFileSync(imagePath);
            const base64Image = imageBuffer.toString("base64");
            const mimeType = path.extname(feature.image).slice(1);
            const dataUri = `data:image/${mimeType};base64,${base64Image}`;
            return `${feature.response}\n[IMAGE:${dataUri}]`;
          }
        } catch (e) {
          console.error("Chatbot: Error reading image for knowledge base:", e);
        }
      }
      return feature.response;
    }
  }
  return null;
}
