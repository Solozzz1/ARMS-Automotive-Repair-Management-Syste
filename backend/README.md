<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

## ARMS local development: ports and the frontend

The API reads `PORT` from `backend/.env` (see `backend/.env.example`; default **3000**). Local **`backend/.env.example`** sets **`PORT_AUTO_INCREMENT=false`** so the API stays on `PORT` and matches the Vite dev proxy. If you enable `PORT_AUTO_INCREMENT`, Nest may bind to **3001+**; then set **`VITE_DEV_PROXY_TARGET`** in `frontend/.env` to that origin, or rely on [`frontend/vite.config.ts`](../frontend/vite.config.ts) reading `PORT` from `backend/.env` when `VITE_DEV_PROXY_TARGET` is unset.

**Recommended:** from the **repository root**, run **`npm run dev`** — it forces `PORT=3000`, disables port auto-increment for that process, and sets `VITE_DEV_PROXY_TARGET=http://127.0.0.1:3000` for Vite so the proxy cannot drift.

If the API is not on the proxy target, set `VITE_DEV_PROXY_TARGET` (or `VITE_API_BASE_URL` when not using the proxy) in `frontend/.env` to the same origin the browser must reach.

### Free default dev ports (3000 and 3001)

Before starting the backend again, you can stop whatever is listening on **3000** and **3001** (typical when an old Nest instance is still running or auto-increment left a listener behind):

```bash
npm run free-ports
```

Optional explicit ports (run from **`backend`**, or use the same path from repo root):

```bash
cd backend
node ./scripts/free-dev-ports.js 3000 3001 3002
```

From **`frontend`** you can run the same behavior without changing directory:

```bash
npm run free-ports -- 3000 3001 3002
```

On Windows this parses `netstat -ano`; on macOS and Linux it uses `lsof`. It sends **SIGKILL** to matching processes, so only use it when you intend to stop those listeners (often stray `node` processes). It does not stop processes only using other ports (for example Vite on **5173**).

After the API is listening on the same origin Vite proxies to (default **http://127.0.0.1:3000** from `frontend/vite.config.ts` when `VITE_DEV_PROXY_TARGET` is unset and `PORT` in `backend/.env` is 3000), the SPA works without extra `frontend/.env` changes.

### SQLite database file (single-node)

ARMS uses a single SQLite file (`SQLITE_PATH` in `.env`, default under `backend/`). Treat the API as **one active writer** per database file: avoid running multiple API processes against the same path, and schedule **file-level backups** (copy the `.sqlite` file while traffic is quiesced or use your platform snapshotting) before upgrades. Horizontal scaling would require a different database driver and is out of scope for the current SQLite-only constraint.

## Project setup

```bash
$ npm install
```

## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

## Run tests

```bash
# unit tests
$ npm run test

# e2e tests
$ npm run test:e2e

# test coverage
$ npm run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ npm install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
