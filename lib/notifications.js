import connectDB from "@/lib/mongodb";
import Notification from "@/lib/models/Notification";

export async function createNotification(data) {
  await connectDB();

  // Stock alert baar baar na bane — dedupeKey se upsert
  if (data.dedupeKey) {
    return Notification.findOneAndUpdate(
      { dedupeKey: data.dedupeKey },
      { $setOnInsert: data },
      { upsert: true, new: true }
    );
  }

  return Notification.create(data);
}