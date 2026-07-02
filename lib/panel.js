//---------------------[ LIB: PANEL ] -----------------------\\

import axios from 'axios'
import config from '../settings/settings.js'

const PANEL_URL = config.panel.url
const API_KEY_APP = config.panel.api_key_app
const LOCATION_ID = config.panel.location_id
const EGG_ID = config.panel.egg_id

const appAxios = axios.create({
  baseURL: `${PANEL_URL}/api/application`,
  headers: {
    'Authorization': `Bearer ${API_KEY_APP}`,
    'Content-Type': 'application/json',
    'Accept': 'Application/vnd.pterodactyl.v1+json'
  }
})

export async function createUser(username, password, email, isAdmin = false) {
  try {
    const res = await appAxios.post('/users', {
      username: username,
      email: email,
      first_name: username,
      last_name: 'User',
      password: password,
      root_admin: isAdmin,
      language: 'en'
    })
    return res.data.attributes
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function createServer(name, userId, ram, disk, cpu) {
  try {
    const res = await appAxios.post('/servers', {
      name: name,
      user: userId,
      egg: EGG_ID,
      docker_image: 'ghcr.io/parkervcp/yolks:nodejs_18',
      startup: 'if [[ -d .git ]] && [[ {{AUTO_UPDATE}} == "1" ]]; then git pull; fi; if [[ ! -z {{NODE_PACKAGES}} ]]; then npm install {{NODE_PACKAGES}}; fi; if [[ ! -z {{UNCONVENTIONAL_ENV_VAR}} ]]; then export {{UNCONVENTIONAL_ENV_VAR}}; fi; if [ -f /home/container/package.json ]; then npm install; fi; npm start;',
      environment: {
        INST: 'npm',
        USER_UPLOAD: '0',
        AUTO_UPDATE: '0',
        CMD_RUN: 'npm start'
      },
      limits: {
        memory: ram,
        swap: 0,
        disk: disk,
        io: 500,
        cpu: cpu
      },
      feature_limits: {
        databases: 0,
        backups: 0,
        allocations: 1
      },
      allocation: {
        default: 0
      },
      deploy: {
        locations: [LOCATION_ID],
        dedicated_ip: false,
        port_range: []
      },
      description: 'by elynn'
    })
    return res.data.attributes
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function deleteServer(serverId) {
  try {
    await appAxios.delete(`/servers/${serverId}`)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function deleteUser(userId) {
  try {
    await appAxios.delete(`/users/${userId}`)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function listUsers() {
  try {
    const res = await appAxios.get('/users')
    return res.data.data.map(u => u.attributes)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function listServers() {
  try {
    const res = await appAxios.get('/servers')
    return res.data.data.map(s => s.attributes)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function suspendServer(serverId) {
  try {
    await appAxios.post(`/servers/${serverId}/suspend`)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export async function unsuspendServer(serverId) {
  try {
    await appAxios.post(`/servers/${serverId}/unsuspend`)
  } catch (err) {
    throw new Error(err.response?.data?.errors?.[0]?.detail || err.message)
  }
}

export const PANEL_CONFIG = {
  url: PANEL_URL
}
