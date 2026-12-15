/* One-way platforms: y is altitude above the main floor. */
const teamPlatforms=[{left:148,right:354,y:215},{left:530,right:738,y:215}];
function teamSupport(f){if(f.y<=.5&&f.vy<=0)return 0;if(f.dropTime>0||Math.abs(f.vy)>1)return null;const p=teamPlatforms.find(p=>f.x>=p.left&&f.x<=p.right&&Math.abs(f.y-p.y)<1);return p?p.y:null;}
function teamGrounded(f){return teamSupport(f)!==null;}
function teamVertical(f,dt){f.dropTime=Math.max(0,(f.dropTime||0)-dt);const support=teamSupport(f);if(support!==null&&f.vy<=0){f.y=support;f.vy=0;return false;}const prev=f.y;f.y+=f.vy*dt;f.vy-=1500*dt;if(f.vy<=0){let landing=0;if(!f.dropTime){for(const p of teamPlatforms)if(f.x>=p.left&&f.x<=p.right&&prev>=p.y&&f.y<=p.y)landing=Math.max(landing,p.y);}if(landing||f.y<=0){f.y=landing;f.vy=0;f.landing=.13;return true;}}return false;}
function teamDrop(f){if((teamSupport(f)||0)>0){f.dropTime=.28;f.vy=-120;f.y-=2;f.jumpPrep=0;return true;}return false;}
