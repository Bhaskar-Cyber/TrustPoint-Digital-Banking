import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Mock Database
let users = [
  { uid: "mock-123", email: "vadaibhaskar123@gmail.com", fullName: "Bhaskar Vadai", accountNumber: "TP-8740-001", balance: 15420.50, role: "admin", isBlocked: false },
  { uid: "mock-456", email: "bob@example.com", fullName: "Bob Smith", accountNumber: "TP-8740-102", balance: 500.00, role: "user", isBlocked: false },
  { uid: "mock-789", email: "alice@example.com", fullName: "Alice Jones", accountNumber: "TP-8740-205", balance: 25000.00, role: "user", isBlocked: false },
];

let transactions = [
  { id: "tx1", fromUid: "sys", toUid: "mock-123", amount: 5000, type: "deposit", status: "success", description: "Opening Balance", timestamp: new Date(Date.now() - 86400000 * 5).toISOString() },
  { id: "tx2", fromUid: "mock-123", toUid: "mock-456", amount: 200, type: "transfer", status: "success", description: "Lunch", timestamp: new Date(Date.now() - 3600000).toISOString() },
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "TrustPoint Banking API is online", timestamp: new Date() });
  });

  // Get current user profile
  app.get("/api/me", (req, res) => {
    const user = users.find(u => u.uid === "mock-123"); // Hardcoded for demo
    res.json(user);
  });

  // Get transactions for a user
  app.get("/api/transactions", (req, res) => {
    const uid = req.query.uid || "mock-123";
    const userTxs = transactions.filter(t => t.fromUid === uid || t.toUid === uid);
    res.json(userTxs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
  });

  // Money Transfer Logic
  app.post("/api/transfer", (req, res) => {
    const { fromUid, toAccount, amount, description } = req.body;
    
    const sender = users.find(u => u.uid === fromUid);
    const receiver = users.find(u => u.accountNumber === toAccount);

    if (!sender) return res.status(404).json({ error: "Sender not found" });
    if (!receiver) return res.status(404).json({ error: "Recipient account not found" });
    if (sender.balance < amount) return res.status(400).json({ error: "Insufficient funds" });
    if (sender.isBlocked) return res.status(403).json({ error: "Your account is blocked. Please contact admin." });

    // Atomic Operation simulation
    sender.balance -= amount;
    receiver.balance += amount;

    const tx = {
      id: `tx-${Date.now()}`,
      fromUid: sender.uid,
      toUid: receiver.uid,
      amount,
      type: "transfer",
      status: "success",
      description: description || "Money Transfer",
      timestamp: new Date().toISOString()
    };

    transactions.push(tx);
    res.json({ success: true, transaction: tx, newBalance: sender.balance });
  });

  // Admin Routes
  app.get("/api/admin/users", (req, res) => {
    res.json(users);
  });

  app.post("/api/admin/block", (req, res) => {
    const { uid, block } = req.body;
    const user = users.find(u => u.uid === uid);
    if (user) {
      user.isBlocked = block;
      res.json({ success: true, user });
    } else {
      res.status(404).json({ error: "User not found" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TrustPoint Banking running on http://localhost:${PORT}`);
  });
}

startServer();
