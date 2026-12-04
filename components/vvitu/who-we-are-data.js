// =========================================================================
// "Who We Are" (the hero) — the content the site ships with
// =========================================================================
//
// Since 2026-12-01 the hero is edited in Admin → Website → Who We Are and
// stored in MongoDB (`vvitu_settings`, _id 'site-hero'). This file is the
// starting point the admin opens with until the first save, and the fallback
// the site renders whenever the database cannot be read — not the place to
// edit the live hero.
//
// Gallery photos: these are files in public/, referenced by path. Photos an
// admin uploads live in MongoDB (/api/catalog/image/<id>) instead, because
// Vercel's filesystem is read-only.

const GALLERY_DIR = '/assets/images/vvitu/project-images/about_torii/';

// Slide order tells the collaboration story in four beats:
// 1) credibility & launch, 2) the year-wise program ladder,
// 3) where and what students learn on, 4) outcomes and the people behind it.
//
// `visible: false` is the old "commented out" slide: kept, but not shown.
const SLIDES = [
	['Visionary_Leadership_hq.jpg', 'Visionary Leadership', 'Guided by industry visionaries and academic leaders shaping future-ready talent.'],
	// Hidden — the photo on file is SRKR's signing, not VVITU's. Replace the
	// picture in the admin and switch the slide on once VVITU's is available.
	['Official_MOU.jpg', 'Official MOU', 'Strategic institutional collaboration with VVITU to deliver enterprise tech excellence.', false],
	['Prarambh_Event.jpg', 'Prarambh Launch', 'Our grand launch ceremony welcoming an entire engineering cohort into the ToriiMinds journey.'],
	['Bamboo_Coder.jpeg', 'Bamboo Coder', '1st Year foundation track mastering computational logic and hands-on coding in C.'],
	['SkillUp_Coder.jpeg', 'SkillUp Coder', '2nd Year problem-solving track mastering Data Structures, Algorithms & LeetCode patterns.'],
	['AI_Ready_Engineer.jpeg', 'AI Ready Engineer Program', '2nd Year industry track covering problem solving & DSA, advanced competitive programming and applied AI engineering.'],
	['Moon_Coder.jpeg', 'Moon Coder', 'Elite platform for learning advanced problem-solving methods. (Exclusive for 2029 Passouts)'],
	['Owl_coder.jpeg', 'Owl Coder', 'Elite platform for advanced coders and competitive champions. (Exclusive for 2028 Passouts)'],
	['owl_coder_Ai_Integrated_coding_platform.jpeg', 'Owl Coder AI Platform', 'AI-integrated coding platform delivering guided problem sets, live evaluation, and contest-grade practice for our competitive champions.'],
	['Our_Class_Rooms.jpg', 'Our Classrooms', 'Modern smart classrooms where every student learns hands-on with live mentor guidance.'],
	['Myna_AI_integrated_communication_platform.jpg', 'Myna AI Platform', 'AI-powered communication coach with 25 LSRW modules building interview and placement readiness.'],
	['Torii_Connect_Stalls.jpeg', 'Torii Connect Expo', 'Interactive domain stalls where students explore Data Structures, Java, DBMS, and hiring roles.'],
	['certifications.JPG', 'Global Certifications', 'Industry-recognized credentials in AWS Cloud, ServiceNow, Claude AI & DevOps.'],
	// Padded to a true 16:10 from the supplied 1.92:1 poster so object-fit:
	// cover crops nothing (see git history of who-we-are.jsx for the numbers).
	['Proud_AI_Technology_Partners.jpg', 'Our AI Technology Partners', 'Officially partnered with Anthropic (Claude) & OpenAI — enterprise-grade AI tools and certification pathways powering every ToriiMinds classroom.'],
	['torii_team.JPG', 'Torii Team', 'Dedicated mentors, platform architects, and industry practitioners driving student transformation.'],
];

export const BUILTIN_HERO = {
	lead: 'Your Gateway to',
	// "Your Gateway to …": the highlighted phrase rolls every few seconds, the
	// new one dropping in from the top while the old one leaves through the
	// bottom. Same five phrases as the NGI × ToriiMinds hero.
	phrases: [
		'Tech Excellence',
		'Industry Certifications',
		'World-Class Branding',
		'AI Centres of Excellence',
		'Dream Careers',
	],
	paragraph: 'ToriiMinds is a comprehensive tech education platform transforming engineering students into industry-ready professionals through structured coding, AI integration, and career-readiness training from first year through graduation.',
	ctas: [
		{ label: 'Explore Programs →', target: '#programs' },
		{ label: 'Browse Courses', target: '#courses' },
	],
	stats: [
		{ value: '5+', label: 'Flagship Programs' },
		{ value: '2', label: 'Specialized Tracks' },
		{ value: '100%', label: 'Hands-on Labs' },
	],
	slides: SLIDES.map(([file, title, caption, visible = true]) => ({
		key: file.replace(/\.[a-z]+$/i, '').toLowerCase(),
		title,
		caption,
		image: { src: `${GALLERY_DIR}${file}` },
		visible,
	})),
};

export default BUILTIN_HERO;
