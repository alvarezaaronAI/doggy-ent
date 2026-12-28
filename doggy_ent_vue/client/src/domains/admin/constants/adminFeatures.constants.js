import { APPLICATION_SURFACE } from '../../../shared/config/applicationSurface.js'

export const SYSTEM_BLUEPRINT_AVAILABLE = import.meta.env.DEV || APPLICATION_SURFACE === 'admin'
