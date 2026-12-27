const github = "https://github.com/Sangramjeet-Kumar";

export const profile = {
  github,
  skills: [
    {
      title: "Languages & fundamentals",
      groups: [
        { title: "Languages", items: ["Java", "JavaScript", "SQL", "Python", "C"] },
        { title: "Fundamentals", items: ["Data Structures", "Algorithms", "Operating Systems", "Computer Networks"] },
      ],
    },
    {
      title: "Full-stack development",
      items: ["React", "Next.js", "Node.js", "Express.js", "Spring Boot", "REST APIs", "HTML & CSS"],
    },
    {
      title: "Data, cloud & tools",
      items: ["PostgreSQL", "MongoDB", "Redis", "Supabase", "AWS Amplify", "Docker", "Git", "Postman"],
    },
    {
      title: "AI & automation",
      items: ["LLMs", "AI agents", "RAG", "Tool calling", "Structured outputs", "LLM evaluation", "n8n"],
    },
  ],
  projects: [
    {
      id: "privychat",
      title: "PrivyChat",
      scene: "chat",
      category: "Private messaging",
      summary: "Chat starts when both people accept. If you go offline, PrivyChat queues your messages and sends them when you reconnect.",
      points: [
        "Supabase Realtime powers presence, typing indicators, read receipts, and reactions.",
        "An IndexedDB outbox and unique message IDs prevent duplicate sends on retry.",
        "Row-level security and server-side membership checks restrict access to each conversation.",
      ],
      tags: ["TypeScript", "Next.js", "Supabase", "AWS Amplify"],
      repository: "Private-Chat-App-Supabase-NextJS",
    },
    {
      id: "mesh-settlement",
      title: "Mesh Settlement",
      scene: "mesh",
      category: "Distributed payments",
      summary: "Payments travel through a simulated mesh network. When several bridges deliver the same payment at once, the ledger records it once.",
      points: [
        "Atomic Redis claims and PostgreSQL optimistic locking handle concurrent uploads.",
        "Concurrency tests check for duplicate ledger entries.",
        "RSA-OAEP and AES-GCM protect the payment packets.",
      ],
      tags: ["Java", "Spring Boot", "PostgreSQL", "Redis"],
      repository: "Mesh-Routed-Deferred-Settlement-System",
    },
    {
      id: "holdmyseat",
      title: "HoldMySeat",
      scene: "seats",
      category: "Live ticket booking",
      summary: "Two people can pick the same seat at the same time. Only one gets a hold, and the seat returns to the live map if that hold expires.",
      points: [
        "An atomic seat claim decides which request gets the hold.",
        "Idempotent checkout prevents repeated requests from creating duplicate bookings.",
      ],
      tags: ["MongoDB", "Express", "React", "Node.js"],
      repository: "HoldMySeat---Concurrency-Safe-Movie-Ticket-Booking",
    },
    {
      title: "SprintFlow",
      icon: "board",
      language: "TypeScript",
      repository: "SprintFlow---Agile-Software-Management-Tool",
    },
    {
      title: "Cafe POS",
      icon: "coffee",
      language: "JavaScript",
      repository: "FullStack_Cafe_POS",
    },
    {
      title: "Hospital Management",
      icon: "health",
      language: "Golang",
      repository: "Hospital_Management_Project",
    },
    {
      title: "OnGo Rentals",
      icon: "key",
      language: "JavaScript",
      repository: "OnGo-Rentals-",
    },
    {
      title: "FPS Game",
      icon: "game",
      language: "C#",
      repository: "FPS-Shooting-Game",
    },
  ],
};

export const archived = profile.projects.filter(project => !project.scene);
