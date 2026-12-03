import { GlobalProvider } from './config/global-user';
import Router from './config/router';

export default function App() {
  return (
    <GlobalProvider>
      <Router />
    </GlobalProvider>
  );
}