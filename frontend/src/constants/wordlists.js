export const READABILITY_TARGETS = {
  accessible: { label: 'Accessible', grade: 6 },
  default:    { label: 'Default',    grade: 9 },
  technical:  { label: 'Technical',  grade: 12 },
};

export const ADVERB_EXCLUSIONS = new Set([
  'only','early','family','likely','lovely','friendly','lonely','ugly',
  'deadly','lively','silly','holy','belly','ally','bully','daily','rally',
  'tally','valley','really','very','already','finally','nearly','clearly',
  'simply','hardly','barely','mostly','lately','fly','dry','sky',
]);

export const QUALIFIERS = [
  'maybe','perhaps','possibly','probably','i think','i believe','i feel',
  'sort of','kind of','a bit','somewhat','rather','quite','fairly','almost',
  'usually','mostly','in my opinion','it seems','it appears','apparently',
  'i suppose','i guess','more or less','to some extent','in a way',
  'for the most part','in some ways','relatively','essentially','generally',
  'basically','largely','roughly','approximately','around','nearly',
];

export const COMPLEX_WORDS = {
  'utilize':'use','utilise':'use','commence':'start','terminate':'end',
  'approximately':'about','additional':'more','assistance':'help',
  'attempt':'try','demonstrate':'show','facilitate':'help',
  'implement':'do','numerous':'many','obtain':'get',
  'regarding':'about','sufficient':'enough','purchase':'buy','inquire':'ask',
  'require':'need','indicate':'show','provide':'give',
  'ensure':'make sure','inform':'tell',
  'encounter':'meet','possess':'have','maintain':'keep','represent':'show',
  'constitute':'make up','subsequently':'then','previously':'before',
  'frequently':'often','occasionally':'sometimes','immediately':'now',
  'residence':'home','employment':'work','individual':'person',
  'component':'part','initiate':'start','accomplish':'do','determine':'find',
  'formulate':'make','generate':'make','identify':'find','modify':'change',
  'monitor':'watch','notify':'tell','optimize':'improve','prioritize':'rank',
  'validate':'check','verify':'check',
  'accumulate':'gather','administer':'manage','allocate':'give','anticipate':'expect',
  'collaborate':'work together','comprehend':'understand','contribute':'add',
  'coordinate':'manage','eliminate':'remove',
  'enhance':'improve','establish':'set up','evaluate':'assess','exceed':'go beyond',
  'expedite':'speed up','finalize':'finish','incorporate':'include',
  'leverage':'use','mitigate':'reduce','necessitate':'need','optimal':'best',
  'proceed':'go','prohibit':'ban','rationale':'reason',
  'reimburse':'pay back','reside':'live','resolve':'fix','retain':'keep',
  'subsequent':'next','transmit':'send',
};

export const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','in','on','at','to','of','and',
  'but','or','for','nor','so','yet','both','either','not','only','own',
  'same','than','too','very','can','will','just','as','with','from',
  'by','about','into','through','during','before','after','above','below',
  'between','each','few','more','most','other','some','such','this','that',
  'these','those','then','there','here','when','where','who','which','how',
  'all','any','every','no','none','one','two','three',
  'i','me','my','we','our','you','your','he','his','she','her','they','their',
  'it','its','be','been','being','have','has','had','do','does','did',
  'would','could','should','may','might','must','shall','what','if','up',
  'out','over','under','again','further','also','back','get','go','make',
  'like','know','think','see','come','want','use','find','give','tell',
  'work','call','try','ask','need','feel','keep','let','put','seem',
  'leave','show','hear','play','run','move','live','believe','hold',
  'bring','happen','write','provide','sit','stand','lose','pay','meet',
  'include','continue','set','learn','change','lead','understand','watch',
  'follow','stop','create','speak','read','spend','grow','open','walk',
  'win','offer','remember','love','consider','appear','buy','wait','serve',
  'die','send','build','stay','fall','cut','reach','kill','remain','raise',
]);

export const AI_TONES = [
  { value: 'confident',  label: 'Confident',  icon: '💪' },
  { value: 'formal',     label: 'Formal',      icon: '🎩' },
  { value: 'friendly',   label: 'Friendly',    icon: '😊' },
  { value: 'casual',     label: 'Casual',      icon: '😎' },
  { value: 'persuasive', label: 'Persuasive',  icon: '🎯' },
  { value: 'concise',    label: 'Concise',     icon: '✂️' },
  { value: 'detailed',   label: 'Detailed',    icon: '🔍' },
  { value: 'academic',   label: 'Academic',    icon: '📚' },
];
