import { DefaultLoadingManager } from 'three'
import { asURL } from './files.js'
DefaultLoadingManager.setURLModifier(asURL)
// Keep the original application entry and every 3D module. This import
// resolves inside the same classic script, not with a file:// module request.
import('../../src/main.js')
