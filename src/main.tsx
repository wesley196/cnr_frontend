import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import "swiper/swiper-bundle.css";
import "simplebar-react/dist/simplebar.min.css";
import App from "./App.tsx";
import { AppWrapper } from "./components/common/PageMeta.tsx";
import { ThemeProvider } from "./context/ThemeContext.tsx";
import Footer from "./components/footer/Footer.tsx";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { http } from './api/http'

const queryClient = new QueryClient();

// Gestion globale 401: redirection vers /login (adapter la route selon l’app)
http.on('onUnauthorized', () => {
  if (window.location.pathname !== '/login') {
    window.location.assign('/login')
  }
})

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AppWrapper>
          <App />
          <Footer/>
        </AppWrapper>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>
);
