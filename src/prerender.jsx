import { prerenderToNodeStream } from 'react-dom/static';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import App from './App';

export async function renderPage(path) {
  const context = {};
  const application = <HelmetProvider context={context}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></HelmetProvider>;
  const { prelude } = await prerenderToNodeStream(
    application,
    { onError(error) { throw error; } },
  );
  prelude.setEncoding('utf8');
  let body = '';
  for await (const chunk of prelude) body += chunk;
  // Once lazy modules have resolved, render their HTML without React's inline streaming scripts.
  if (/<script>/.test(body)) body = renderToString(application);
  const head = context.helmet ? ['title', 'meta', 'link', 'script'].map(key => context.helmet[key].toString()).join('') : '';
  return { body, head };
}
