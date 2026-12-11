// Developer-only editorial copy. Private project descriptions describe the approved
// study scope, not a claim of public availability, ownership or production readiness.
type Study = { name: string; description: string };
type Entry = {
  id: string;
  project: {name: string; description: string; stack: string; repo?: string};
  question: string; architecture: readonly [Study, Study, Study];
  decision: string; challenge: string; evidence: string; status: string; credit: string;
};
const entries: readonly Entry[] = [
  {
    id:'sneak-peek', project:{name:'Sneak-Peek', description:'Private desktop application study exploring contextual intelligence, retrieval-augmented generation and conversational assistance.', stack:'Electron · TypeScript · retrieval and model integration'},
    question:'How can a desktop assistant use relevant context without losing source boundaries?',
    architecture:[
      {name:'Contextual Intelligence', description:'The study explores supported conversational context and selecting information relevant to a request. Context access must respect source permissions.'},
      {name:'Retrieval-Augmented Generation', description:'Authorized project and document sources are the focus of retrieval, embeddings, vector storage and evidence selection. Capability coverage remains under review.'},
      {name:'Response Generation', description:'Answer planning, model-provider routing, conversation state and streamed responses are the engineering focus. Production readiness is not claimed.'},
    ],
    decision:'Separate context selection, evidence retrieval and answer generation.', challenge:'Keep provenance, access permissions and relevance clear.',
    evidence:'Private repository structure and dependency inventory reviewed. Public technical details and walkthrough are not approved.',
    status:'Private development · publication review pending', credit:'Inherited and third-party code may be present. Individual contributions, original attribution and license clearance must be confirmed before release.',
  },
  {
    id:'linkship', project:{name:'Linkship',description:'A URL-shortening platform with custom aliases, QR codes, authenticated link management and click analytics.',stack:'Python · Django REST Framework · PostgreSQL · Redis · Celery',repo:'https://github.com/Abitesh/Linkship'},
    question:'How can link resolution and analytics be organized as distinct backend responsibilities?',
    architecture:[
      {name:'Link Management',description:'Validates destination URLs and custom aliases, creates unique short codes and generates QR images. Redirect handling checks active links and expiration.'},
      {name:'Analytics & Background Processing',description:'A Celery task enriches click records with device, browser and location data. The current redirect calls the task directly; fully asynchronous dispatch is not verified.'},
      {name:'Backend Infrastructure',description:'Django and DRF provide owner-scoped APIs with session and JWT authentication. PostgreSQL stores links and clicks; Redis supports caching and the Celery broker configuration.'},
    ],
    decision:'Separate analytics logic from link management and resolution; reuse cached lookup data.',challenge:'Keep redirect handling correct and analytics processing reliable.',
    evidence:'Public README, link creation service, redirect view, analytics task and authentication settings reviewed; no fresh project execution or performance measurement.',
    status:'Public repository · production-style project',credit:'Abitesh is named as author in the README. Frameworks, dependencies and third-party components retain their respective credits.',
  },
  {
    id:'geospatial-dispatch',project:{name:'GeoSpatial Dispatch',description:'A collaborative course project for location-based ride dispatch, spatial discovery and live agent tracking.',stack:'Java · Spring Boot · PostgreSQL/PostGIS · STOMP WebSockets',repo:'https://github.com/Abitesh/geospatial-dispatch'},
    question:'How can dispatch and live trip updates share consistent spatial information?',
    architecture:[
      {name:'Ride & Agent Dispatch',description:'Ride creation looks up the closest available agent via the spatial repository, persists the assignment and marks the agent dispatched. A separate service compares coordinate distances.'},
      {name:'Geospatial Routing',description:'PostGIS supports spatial discovery and nearest-agent lookup. An internal Dijkstra strategy operates on graph nodes; OSRM supplies external road routes and Nominatim is used for geocoding.'},
      {name:'Real-Time Location Updates',description:'Agent updates persist coordinates and heartbeat information. The service broadcasts active-ride locations over a WebSocket/STOMP channel for the passenger map.'},
    ],
    decision:'Keep spatial persistence, dispatch, routing and notifications in distinct services.',challenge:'Keep agent availability, stored positions and ride state consistent.',
    evidence:'Public README, ride and dispatch services, spatial repository, routing strategy and agent update service reviewed; no fresh runtime tests.',
    status:'Collaborative institute course project',credit:'README credits Abitesh with schema, PostGIS, spatial queries, DTOs, models, REST services and WebSocket integration. Teammates S.S.D.B. Gangadgar and Korra Lokesh contributed backend setup, mapping/geocoding, frontend/UI and repository management.',
  },
  {
    id:'sneak-peek-web',project:{name:'Sneak-Peek Web',description:'Private browser companion study for a desktop application, covering web workspace, accounts and service integration.',stack:'TypeScript · browser application · Node.js web boundary'},
    question:'How can a browser companion coordinate application operations across a trusted web boundary?',
    architecture:[
      {name:'Web Application Architecture',description:'The documented browser companion separates interface views from service access and supports desktop-to-web journeys. Earlier mock-only previews are distinct from later integration fixtures.'},
      {name:'Identity & Account Integration',description:'The documented local fixtures cover account access and identity continuations. Live identity providers and public deployment have not been independently verified.'},
      {name:'Service Integration & Web Boundary',description:'The design explores same-origin API access, service profiles and SDK-based coordination. Readiness fixtures are not evidence of live payments or commercial service availability.'},
    ],
    decision:'Keep browser interface responsibilities separate from trusted service integration.',challenge:'Maintain clear account and service boundaries across desktop and web.',
    evidence:'Private README and local integration documentation reviewed. No private implementation details or live service claims are published.',
    status:'Private development · local integration fixtures',credit:'Contribution and third-party attribution review required before public release; no claim of sole authorship.',
  },
];
export const patterns=['asanoha','seigaiha','shippo','kikko','sayagata','kagome'] as const;
export const accents=['#6d9c82','#7594ad','#b59a64','#4d7760','#ba8a55','#867b9f'];
export const exhibitions=patterns.map((pattern,index)=>({id:entries[index]?.id??`reserved-${index+1}`,name:entries[index]?.project.name??`Project ${String(index+1).padStart(2,'0')} · reserved`,entry:entries[index] as Entry | undefined,pattern,accent:accents[index],side:index%2?'right':'left'}));
export const interests=[
  {title:'Backend Engineering',card:'Backend',description:'I enjoy building the services, application logic and infrastructure that make software reliable behind the scenes.',tools:'Linkship · GeoSpatial Dispatch'},
  {title:'Large Language Models',card:'LLMs',description:'I am interested in how language models process information, use context and power useful AI applications.',tools:'Context · language models'},
  {title:'Retrieval-Augmented Generation',card:'RAG',description:'I explore how retrieval, embeddings and relevant knowledge can help language models produce more informed responses.',tools:'Retrieval · evidence selection'},
  {title:'System Design & Architecture',card:'System design',description:'I enjoy understanding how independent software components communicate and form maintainable, scalable systems.',tools:'Service boundaries'},
  {title:'API Engineering',card:'APIs',description:'I am interested in designing clear interfaces that allow applications and services to exchange information reliably.',tools:'Django REST Framework · Spring Boot'},
  {title:'Database Engineering',card:'Databases',description:'I explore how information can be structured, stored, queried and managed efficiently.',tools:'PostgreSQL · PostGIS'},
  {title:'Caching & Asynchronous Processing',card:'Cache / queues',description:'I am interested in reducing unnecessary work, improving responsiveness and moving suitable tasks into background processing.',tools:'Linkship · Redis / Celery'},
  {title:'Real-Time Systems',card:'Real-time',description:'I enjoy exploring live updates, event-driven communication and systems that respond to changing information.',tools:'GeoSpatial Dispatch · WebSockets'},
  {title:'Authentication & Security',card:'Security',description:'I am interested in identity verification, access control and designing software with security considerations in mind.',tools:'Linkship · session / JWT'},
  {title:'Cloud & Deployment',card:'Cloud',description:'I want to understand how applications move from development environments into reliable, maintainable running infrastructure.',tools:'Deployment · infrastructure'},
] as const;
