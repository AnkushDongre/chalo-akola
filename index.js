/**
 * @format
 */

import 'react-native-gesture-handler';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

ErrorUtils.setGlobalHandler((error, isFatal) => {
  console.error("GLOBAL_JS_CRASH_DUMP:\n" + (error.stack || error.message || error));
});

AppRegistry.registerComponent(appName, () => App);
