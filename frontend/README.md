# NetConfig

The public page uses the visual rules in [DESIGN.md](DESIGN.md). The diagrams on this page show examples. After sign-in the workspace reads the selected network from Express. All screens use English.

## Local development

Use Node.js 22.12 or newer on the Node 22 line. Start the existing API in one terminal from the project root.

```sh
cd backend
npm run dev
```

The backend needs its own dependencies, a PostgreSQL database and the existing backend environment settings. Keep all credentials and signing keys on the server.

Start the web client in a second terminal.

```sh
cd frontend
npm ci
npm run dev
```

Visit http://localhost:5173. The default API origin is http://localhost:3000. Set `VITE_API_URL` in `frontend/.env.local` to change it, then restart Vite. Run `npm run build` inside the frontend directory for a production build.

## Workflow

1. Choose **Get started** to register, then **Sign in**. Create a network with a name and description.
2. Add two switches. Use **Connections** to link their interfaces and inspect the map in **Overview**.
3. In **Configurations**, create a VLAN on the two switches. Select it and choose **Validate selected**. The server checks compatible devices, parameters and conflicts within the selection.
4. **Review deployment** lists the configurations and their targets. **Deploy now** sends a real deployment request. It can apply changes over SSH. Use it only with devices you control. Closing the review before confirming sends no deployment request.
5. The receipt shows the outcome for each configuration. **History** displays the latest entries first and loads ten per page. Filter the list by configuration, status or time range, then select an entry to inspect saved parameters and device results. The localhost Ansible preview and validation alone do not add records to History.

## API coverage

All paths below are relative to the configured API origin. The client calls them as needed, including a single shared token renewal when concurrent requests receive a 401.

| UI action | Express routes |
| --- | --- |
| Register, sign in, account, refresh, sign out | `POST /register`, `POST /login`, `GET /info`, `POST /refreshAccess`, `POST /logout` |
| Network picker and create | `GET /networks`, `POST /networks` |
| Overview info, edit, delete | `GET /networks/:id`, `PATCH /networks/:id`, `DELETE /networks/:id` |
| Devices | `GET /networks/:id/devices`, `POST /networks/:id/devices`, `PATCH /devices/:deviceId`, `DELETE /devices/:deviceId` |
| Connections | `GET /networks/:netId/connections`, `POST /networks/:netId/connections`, `DELETE /connections/:Id` |
| Configurations | `GET /networks/:netId/configurations`, `POST /networks/:netId/configurations`, `DELETE /configurations/:configurationId`, `POST /networks/:networkId/configurations/validate` |
| Confirm deployment and browse history | `POST /networks/:netId/deployments`, `GET /networks/:netId/deployments` |
| Deployment status and device results | `GET /deployments/:id`, `GET /deployments/:id/results` |

The configuration delete endpoint currently returns HTTP 500 for an unused configuration because the installed server ORM lacks `deleteFirst()`. The UI shows the error and keeps the entry visible. The server may also acknowledge registration before the account is saved. Sign-in confirms that the account is available.
