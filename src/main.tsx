import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isMissing } from "@/lib/api";
import { AuthProvider } from "@/lib/auth";
import { AppearanceProvider } from "@/lib/appearance";
import { IconContext } from "@/components/ui-icons";
import "@fontsource-variable/mona-sans/wdth.css";
import "@fontsource-variable/instrument-sans/index.css";
import "@fontsource-variable/instrument-sans/wght-italic.css";
import "@fontsource-variable/fraunces/opsz.css";
import "@fontsource-variable/fraunces/opsz-italic.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource/atkinson-hyperlegible-mono/400.css";
import "@fontsource/atkinson-hyperlegible-mono/700.css";
import App from "./App";
import "./styles.css";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: (failures, error) => failures < 1 && !isMissing(error) } },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppearanceProvider>
            <IconContext.Provider value={{ weight: "bold" }}>
              <App />
            </IconContext.Provider>
          </AppearanceProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
