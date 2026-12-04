import { createApp } from 'vue'
import AdminSystemBlueprintView from '../src/domains/admin/blueprint/AdminSystemBlueprintView.vue'
import './preview.css'

createApp(AdminSystemBlueprintView, { simulationOnly: true }).mount('#app')
