import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { keepReadyPage } from './app/core/page/ready-page';

const showApp = keepReadyPage(document);

bootstrapApplication(App, appConfig)
  .then(showApp)
  .catch((err) => console.error(err));
