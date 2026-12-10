import{StrictMode}from'react';
import{createRoot}from'react-dom/client';
import{BrowserRouter}from'react-router-dom';
import'./styles/fonts.css';
import'@fontsource-variable/bodoni-moda/opsz.css';
import'@fontsource-variable/fraunces/opsz.css';
import'@fontsource-variable/fraunces/opsz-italic.css';
import'./styles/tokens.css';
import'./styles/global.css';
import'./styles/page.css';
import'./styles/editorial.css';
import App from'./App';
import'./styles/glass.css';
createRoot(document.getElementById('root')!).render(<StrictMode>
    <BrowserRouter>
      <App/>
    </BrowserRouter>
  </StrictMode>);
