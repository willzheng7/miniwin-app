import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { dbReady } from "@/integrations/supabase/client";

// 先等本地服务的数据到位（最多等 2 秒，服务挂了也照常打开）
Promise.race([dbReady, new Promise((r) => setTimeout(r, 2000))]).finally(() => {
  createRoot(document.getElementById("root")!).render(<App />);
});
