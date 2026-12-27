# Sangramjeet Kumar

Software engineering portfolio covering real-time applications, concurrent backend systems, and AI workflows. It brings together selected projects, internship experience at FlyRank AI and IIT Jammu, and my resume.

[sangramjeet.dev](https://sangramjeet.dev) · [Resume PDF](assets/Sangramjeet_Kumar_Resume.pdf) · [LinkedIn](https://www.linkedin.com/in/sangramjeet-kumar/)

## Selected projects

| Project | What it does | Stack |
| --- | --- | --- |
| [PrivyChat](https://github.com/Sangramjeet-Kumar/Private-Chat-App-Supabase-NextJS) | Private messaging with chat requests, live presence, and an offline outbox that retries on reconnect. | TypeScript, Next.js, Supabase |
| [Mesh Settlement](https://github.com/Sangramjeet-Kumar/Mesh-Routed-Deferred-Settlement-System) | Routes payments through a simulated mesh network and records each settlement once, even when multiple bridges upload it concurrently. | Java, Spring Boot, PostgreSQL, Redis |
| [HoldMySeat](https://github.com/Sangramjeet-Kumar/HoldMySeat---Concurrency-Safe-Movie-Ticket-Booking) | Movie ticket booking with atomic seat claims, expiring holds, live seat updates, and idempotent checkout. | MongoDB, Express, React, Node.js |

## About the site

A fixed WebGL backdrop changes scenes as you scroll. An exploded processor introduces the technical skills, each featured project gets its own scene, and two ID badges on woven lanyards trade places as you move between the internships. The layout adapts to desktop and mobile screens, and rendering pauses when the tab is hidden.

The site uses HTML, CSS, and JavaScript with Three.js for the 3D scenes. The scroll timeline lives in [`scenes.js`](scenes.js), the project and badge models in [`projects.js`](projects.js) and [`badges.js`](badges.js), and the project descriptions and skills in [`profile.js`](profile.js). The bundled Three.js files are distributed under the [MIT license](vendor/LICENSE).
