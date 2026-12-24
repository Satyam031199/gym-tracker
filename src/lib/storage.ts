import { Files } from 'files-sdk'
import { neon } from 'files-sdk/neon'

/** Private bucket declared in neon.ts. Credentials, endpoint and region come from the AWS_* variables Neon writes. */
export const BUCKET = 'uploads'

let files: Files | undefined
export function storage(): Files {
  files ??= new Files({ adapter: neon({ bucket: BUCKET }) })
  return files
}
