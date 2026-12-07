import { caseStudies } from '@/content/day4';
export const patterns=['asanoha','seigaiha','shippo','kikko','sayagata','kagome'] as const;
export const accents=['#6d9c82','#7594ad','#b59a64','#4d7760','#ba8a55','#867b9f'];
export const exhibitions=patterns.map((pattern,index)=>({id:caseStudies[index]?.id??`reserved-${index+1}`,name:caseStudies[index]?.project.name??`Project ${String(index+1).padStart(2,'0')} · reserved`,entry:caseStudies[index],pattern,accent:accents[index],side:index%2?'right':'left',media:[] as {src:string;alt:string;caption:string}[]}));
export const interests=[
  {title:'AI applications',description:'Context planning and generation in the documented Sneak-Peek pipeline.',tools:'Electron · TypeScript'},
  {title:'Retrieval',description:'Authorized sources, evidence selection and retrieval-augmented generation.',tools:'RAG · context selection'},
  {title:'Backend engineering',description:'Request lifecycles and separation of latency-sensitive work from background processing.',tools:'Django · Spring Boot'},
  {title:'APIs',description:'Authenticated APIs and request handling in the documented project flows.',tools:'Django REST Framework'},
  {title:'Background processing',description:'Asynchronous click analytics in Linkship.',tools:'Celery · Redis'},
  {title:'Data systems',description:'Storage and caching in the documented analytics and dispatch flows.',tools:'PostgreSQL · Redis'},
  {title:'Geospatial systems',description:'Spatial assignment and route data in GeoSpatial Dispatch.',tools:'PostGIS · OSRM'},
  {title:'Live updates',description:'Trip-position updates sent over a separate channel.',tools:'WebSockets'},
  {title:'Desktop software',description:'The Electron client brings supported conversation and screen context into a request.',tools:'Electron'},
  {title:'System architecture',description:'Separating planning, retrieval, generation and background work into understandable paths.',tools:'Request lifecycle'}
] as const;
