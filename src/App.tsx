import React from "react";
import AppRoutes from "./routes/AppRoutes";
import "./fonts.css";
import { Toaster } from "react-hot-toast";
import { SidebarProvider } from "./context/SidebarContext";
import MobileOnlyGuard from "./components/MobileOnlyGuard/MobileOnlyGuard";
import PwaInstallPrompt from "./components/PwaInstallPrompt/PwaInstallPrompt";

const App: React.FC = () => {
  return (
        <SidebarProvider>
          <MobileOnlyGuard>
            <AppRoutes />
            <PwaInstallPrompt />
            <Toaster position="top-center" toastOptions={{
              style:{direction:"rtl",maxWidth:"90vw"},
              error:{style:{background:"#fff1eb",color:"#7c210b",border:"1px solid #c2410c"},ariaProps:{role:"alert","aria-live":"assertive"}}
            }} />
          </MobileOnlyGuard>
        </SidebarProvider>
  );
};

export default App;
