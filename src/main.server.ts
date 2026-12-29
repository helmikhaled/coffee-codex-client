import { bootstrapApplication, BootstrapContext } from '@angular/platform-browser';
import { App } from './app/app';
import { serverConfig } from './app/app.config.server';

/** Renders pages during the build. No server runs this. */
export default (context: BootstrapContext) => bootstrapApplication(App, serverConfig, context);
