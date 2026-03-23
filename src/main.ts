import { open } from "sqlite";
import sqlite3 from "sqlite3";

import { createSchema } from "./schema.js";
import { getOverduePendingOrders } from "./queries/order_queries.js";
import { sendSlackMessage } from "./slack.js";

async function main() {
  const db = await open({
    filename: "ecommerce.db",
    driver: sqlite3.Database,
  });

  await createSchema(db);

  const overdueOrders = await getOverduePendingOrders(db);

  for (const order of overdueOrders) {
    const message =
      `*Overdue Pending Order Alert*\n` +
      `Order: ${order.order_number} (${order.days_pending} days pending)\n` +
      `Customer: ${order.customer_name}\n` +
      `Phone: ${order.phone ?? "N/A"}`;

    await sendSlackMessage("#order-alerts", message);
  }
}

main();
