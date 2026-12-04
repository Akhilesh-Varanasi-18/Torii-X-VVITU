// "Courses We Offer" — the built-in course cards.
//
// These are the cards that used to be hard-coded in courses.jsx, moved here
// unchanged (text, colours, icons, order) so the catalogue can copy them into
// MongoDB once. From then on Admin → Programs & Courses → Courses is where they
// are edited, shown or hidden, and reordered; this file is only the starting
// point and the fallback if the database is unreachable (see
// lib/catalog-view.js).
//
// Each card belongs to a course syllabus in programs-data.js by `courseKey`
// (the syllabus `id`). Two cards carried their own ids that differ from their
// syllabus — 'owl-cp-dsa' opens 'owl-adv-dsa', 'moon-dsa-ready' opens
// 'moon-dsa-mastery' — so the link is explicit here rather than resolved from
// a programme position (`courseIndex`), which silently pointed at the wrong
// syllabus whenever a programme's course list changed.
//
//   show      true = on the site now; false = the PARKED cards (Full Stack and
//             Flutter parked 2026-11-03, the Moon Coder cards 2026-10-30, and
//             the older not-on-offer ones). Kept so they can be shown again
//             from the admin with one switch.
//   icon      a key into components/vvitu/catalog-icons.jsx
//   accent    a key into ACCENTS in lib/catalog-schema.js

const courseCards = [
    {
        courseKey: 'skillup-problem-solving-dsa',
        show: true,
        programKey: 'aiready',
        categoryLabel: 'Core DSA',
        programLabel: 'AI Ready Program',
        yearLabel: '2nd Year',
        accent: 'orange',
        icon: 'graph',
        description: 'One end-to-end track from programming fundamentals through core data structures and algorithms — arrays, strings, searching, sorting, hashing, recursion, stacks, queues, linked lists and trees.',
        highlights: [
            'Big-O analysis, hashing, two pointers & sliding window',
            'Stacks, queues, linked lists & binary tree traversals'
        ],
        tags: ['Arrays & Strings', 'Searching & Sorting', 'Hashing & Sets', 'Recursion', 'Linked Lists & Trees'],
    },
    {
        courseKey: 'owl-adv-dsa',
        show: true,
        programKey: 'aiready',
        title: 'Advanced Competitive Programming & DSA',
        categoryLabel: 'Expert CP',
        programLabel: 'AI Ready Program',
        yearLabel: '2nd Year',
        accent: 'coral',
        icon: 'layers',
        description: 'Elite competitive programming track covering advanced trees, graphs, Tries, segment trees, DP with bitmasks, and number theory.',
        highlights: [
            'Segment Trees, Fenwick Trees & Tries',
            'String algorithms (KMP, Z-Algo) & Bitmask DP'
        ],
        tags: ['Advanced Graphs', 'Segment Trees', 'Tries & Bitmask DP', 'String Algorithms', 'Number Theory'],
    },
    {
        courseKey: 'aiready-ai-engineer',
        show: true,
        programKey: 'aiready',
        categoryLabel: 'AI Engineering',
        programLabel: 'AI Ready Program',
        yearLabel: '2nd Year',
        accent: 'coral',
        icon: 'robot',
        // Newest course — its corner glow breathes and the top accent bar
        // sweeps, so the eye lands on it first.
        featured: true,
        description: 'A 16-module path from how large language models actually work through to shipping agentic, retrieval-grounded AI systems in production.',
        highlights: [
            'RAG pipelines grounded in your own data',
            'Autonomous and multi-agent systems that plan and act'
        ],
        tags: ['LLM Foundations', 'Prompt Engineering', 'RAG Systems', 'AI Agents', 'Cloud Deployment'],
    },

    // ── Parked (show: false) ──────────────────────────────────────────────
    {
        courseKey: 'aiready-fullstack',
        show: false,
        programKey: 'aiready',
        categoryLabel: 'Full Stack',
        programLabel: 'AI Ready Program',
        yearLabel: '2nd Year',
        accent: 'coral',
        icon: 'code',
        description: 'End-to-end modern web engineering with HTML5, CSS3, JavaScript, React.js, Node.js, Express and MongoDB.',
        highlights: [
            'Full-stack MERN with JWT authentication',
            'JWT security, Docker & CI/CD deployments'
        ],
        tags: ['React.js', 'Node.js & Express', 'MongoDB Atlas', 'REST APIs', 'Docker CI/CD'],
    },
    {
        courseKey: 'aiready-flutter',
        show: false,
        programKey: 'aiready',
        categoryLabel: 'Mobile App',
        programLabel: 'AI Ready Program',
        yearLabel: '2nd Year',
        accent: 'orange',
        icon: 'phone',
        description: 'Cross-platform mobile app development with Dart, Material Design, Provider state management and Firebase.',
        highlights: [
            'Android & iOS apps from single Dart codebase',
            'Play Store & App Store production publishing'
        ],
        tags: ['Dart OOP', 'Flutter SDK', 'Provider', 'Firebase Auth', 'Play & App Store'],
    },
    {
        courseKey: 'moon-servicenow',
        show: false,
        programKey: 'mooncoder',
        categoryLabel: 'Platform Eng',
        programLabel: 'Moon Coder',
        yearLabel: 'Hostelers',
        accent: 'sunset',
        icon: 'gear',
        description: 'Enterprise IT automation, GlideRecord scripting, Flow Designer, IntegrationHub, and CSA / CAD certification prep.',
        highlights: [
            'GlideRecord & client-server script includes',
            'CSA & CAD certification checkpoint prep'
        ],
        tags: ['Now Platform', 'GlideRecord & Glide APIs', 'Flow Designer', 'IntegrationHub', 'CSA & CAD Prep'],
    },
    {
        courseKey: 'moon-data-analytics',
        show: false,
        programKey: 'mooncoder',
        categoryLabel: 'Data',
        programLabel: 'Moon Coder',
        yearLabel: 'Hostelers',
        accent: 'orange',
        icon: 'chart',
        description: 'Excel, Power BI and Tableau end to end — cleaning and modelling data, DAX, interactive reports, dashboards and published stories.',
        highlights: [
            'Three tools: Excel, Power BI and Tableau',
            'Two capstone dashboard projects'
        ],
        tags: ['Excel & Power Query', 'Power Pivot', 'Power BI & DAX', 'Tableau', 'Dashboards'],
    },
    {
        courseKey: 'aiready-cloud-devops',
        show: false,
        programKey: 'aiready',
        categoryLabel: 'Cloud & DevOps',
        programLabel: 'AI Ready Program',
        yearLabel: '3rd Year',
        accent: 'amber',
        icon: 'cloud',
        description: 'Hands-on enterprise cloud training covering Networking, Linux, AWS Services, Docker, Kubernetes EKS, Terraform, and Amazon Bedrock.',
        highlights: [
            'Kubernetes (EKS), Terraform & CI/CD automation',
            'GenAI on AWS (Bedrock, AgentCore, Q Developer)'
        ],
        tags: ['AWS Core (EC2/S3/VPC)', 'Docker & EKS', 'Terraform IaC', 'Amazon Bedrock AI', 'AWS Cert Prep'],
    },
    {
        courseKey: 'bamboo-c',
        show: false,
        programKey: 'bamboo',
        categoryLabel: 'Foundation',
        programLabel: 'Bamboo Coder',
        yearLabel: '1st Year',
        accent: 'sunset',
        icon: 'cpu',
        description: 'Master computer science fundamentals, memory models, pointer arithmetic, 2D arrays, strings, pointers and structures.',
        highlights: [
            'Pointer arithmetic & dynamic memory management',
            'Searching, sorting & matrix problem solving'
        ],
        tags: ['C Fundamentals', 'Pointer Arithmetic', 'Dynamic Memory', 'Structures', 'Modular Design'],
    },
    {
        courseKey: 'moon-dsa-mastery',
        show: false,
        programKey: 'mooncoder',
        categoryLabel: 'DSA Ready',
        programLabel: 'Moon Coder',
        yearLabel: 'Exclusive 2029 Passouts',
        accent: 'orange',
        icon: 'moon',
        description: 'Structured 15-module problem-solving curriculum from fundamentals through arrays, strings, recursion, hashing, and backtracking.',
        highlights: [
            'Array math, matrices & palindrome patterns',
            'Recursion state trees & basic backtracking'
        ],
        tags: ['Array Math', 'Strings & Palindromes', 'Recursion Stacks', 'HashMaps & HashSets', 'Backtracking'],
    },
];

export default courseCards;
