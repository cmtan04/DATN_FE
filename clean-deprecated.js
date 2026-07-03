import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const targets = [
  'src/modules/location/pages/LocationBooking/useBookingFlow.ts',
  'src/modules/payment/hooks/useCreateCheckout.ts',
  'src/modules/payment/pages/PaymentRedirecting/style.module.scss',
  'src/modules/payment/pages/PaymentCancelled/style.module.scss'
];

targets.forEach(target => {
  const fullPath = path.resolve(__dirname, target);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
      console.log(`Successfully deleted: ${target}`);
    } catch (err) {
      console.error(`Error deleting ${target}:`, err);
    }
  } else {
    console.log(`Already deleted or not found: ${target}`);
  }
});
