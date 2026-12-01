import {WorkflowEntrypoint} from "cloudflare:workers";
import {backupService,exportDatabase,startBackup} from "./backup-service.mjs";
export class ApukaveriBackupWorkflow extends WorkflowEntrypoint {
 async run(event,step){
  return step.do("Export D1 and save private archive",{retries:{limit:0,delay:"1 second"},timeout:"8 minutes"},()=>exportDatabase(this.env,event.payload.id));
 }
}
export default {fetch:backupService,async scheduled(_event,env){await startBackup(env);}};
