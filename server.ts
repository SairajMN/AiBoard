import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Request logging
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  app.use(express.json());

  // Mock Business Data API
  app.get("/api/metrics", (req, res) => {
    res.json({
      revenue: {
        current: 125400,
        previous: 112000,
        trend: "+12%",
        history: [
          { name: "Jan", value: 4000 },
          { name: "Feb", value: 3000 },
          { name: "Mar", value: 2000 },
          { name: "Apr", value: 2780 },
          { name: "May", value: 1890 },
          { name: "Jun", value: 2390 },
          { name: "Jul", value: 3490 },
        ]
      },
      github: {
        activePRs: 12,
        commits24h: 45,
        issuesResolved: 8,
        health: "Excellent"
      },
      stripe: {
        mrr: 85000,
        churn: "1.2%",
        newCustomers: 24
      },
      governance: {
        securityScore: 98,
        complianceStatus: "Compliant",
        lastAudit: new Date().toISOString()
      }
    });
  });

  // Mock AI Decisions Log
  let decisions = [
    {
      id: "1",
      title: "Scale Infrastructure",
      description: "Increase AWS instance count by 20% due to projected traffic spike.",
      agent: "Together/Oumi Decision Engine",
      confidence: 0.94,
      status: "Executed",
      timestamp: new Date(Date.now() - 3600000).toISOString(),
      impact: "Performance",
      reasoning: "Traffic patterns indicate a 40% surge in the next 6 hours. Current capacity is at 85%."
    },
    {
      id: "2",
      title: "Security Patch Deployment",
      description: "Critical vulnerability detected in dependency 'lodash'. Auto-generating PR.",
      agent: "Cline Autonomous Builder",
      confidence: 0.99,
      status: "Pending Review",
      timestamp: new Date(Date.now() - 1800000).toISOString(),
      impact: "Security",
      reasoning: "CVE-2025-XXXX identified. Automated scan suggests immediate patching to prevent prototype pollution."
    }
  ];

  app.get("/api/decisions", (req, res) => {
    res.json(decisions);
  });

  app.post("/api/decisions/:id/status", (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    const decision = decisions.find(d => d.id === id);
    if (decision) {
      decision.status = status;
      res.json(decision);
    } else {
      res.status(404).json({ error: "Decision not found" });
    }
  });

  app.post("/api/decisions", (req, res) => {
    const newDecision = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      ...req.body
    };
    decisions = [newDecision, ...decisions];
    res.json(newDecision);
  });

  // Vite middleware for development
  const isProd = process.env.NODE_ENV === "production" && fs.existsSync(path.join(process.cwd(), "dist"));
  
  if (!isProd) {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        host: '0.0.0.0',
        port: 3000
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
    
    // Fallback for SPA in dev mode if middleware doesn't catch it
    app.use('*', async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = await fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
