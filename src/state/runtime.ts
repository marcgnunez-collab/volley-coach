/* V20.5.9 · Installs the shared read-only match store used by live statistics and boxscore. */
import {createObservableMatchStore,type ObservableMatchStore,type ObservableWindow} from './match-observable';

export function installObservableMatch(win:ObservableWindow):Readonly<ObservableMatchStore>{
 if(win.VC_STATE_2059)return win.VC_STATE_2059;
 const store=createObservableMatchStore(win);
 const api:Readonly<ObservableMatchStore>=Object.freeze({...store,dispose(){
  store.dispose();if(win.VC_STATE_2059===api)delete win.VC_STATE_2059;
 }});
 win.VC_STATE_2059=api;
 return api;
}
