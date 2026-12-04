import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ActionFeedbackProvider} from './hooks/useActionFeedback.tsx';
import {NavigationHistoryProvider} from './hooks/useNavigationHistory.tsx';
import './index.css';

registerSW({immediate: true});

createRoot(document.getElementById('root')!).render(
  <ActionFeedbackProvider>
    <NavigationHistoryProvider>
      <App />
    </NavigationHistoryProvider>
  </ActionFeedbackProvider>,
);
