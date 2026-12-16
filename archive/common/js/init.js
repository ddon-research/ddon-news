/*
*
* JavaScript Document js/init.js
*
*/

/*
*
* DMAIN
*
*/
var __host = location.host;
/*
*
* HREF
*
*/
var __href = location.href;
/*
*
* LOCAL
*
*/
var isLocal = (__host == '');
/*
*
* DEBUG
*
*/
var isDebug = ((__host.indexOf('debug-') != -1) ? 1 : 0);
/*
*
* STAGE
*
*/
var isStage = ((__host.indexOf('stage-') != -1) ? 1 : 0);
/*
*
* UA
*
*/
var __ua = navigator.userAgent;
var isIE7          = (__ua.toUpperCase().indexOf('MSIE 7.') != -1) ? 1 : 0;
var isIE8          = (__ua.toUpperCase().indexOf('MSIE 8.') != -1) ? 1 : 0;
var isiOS          = (__ua.indexOf('iPhone') != -1|| __ua.indexOf('iPad') != -1 || __ua.indexOf('iPod')  != -1) ? 1 : 0;
var isDroid        = (__ua.indexOf('Android') > 0);
var isLAUNCHER     = ((__ua.indexOf('LAUNCHER') != -1) ? 1 : 0);
var isINGAME       = ((__ua.indexOf('GAME') != -1) ? 1 : 0);
var isPS4Launcher  = ((__ua.indexOf('LAUNCHER-PS4') != -1) ? 1 : 0);
var isPS3Launcher  = ((__ua.indexOf('LAUNCHER-PS3') != -1) ? 1 : 0);
var isWinLauncher  = ((__ua.indexOf('LAUNCHER-WIN') != -1) ? 1 : 0);
var isPS4Game      = ((__ua.indexOf('GAME-PS4') != -1) ? 1 : 0);
var isPS3Game      = ((__ua.indexOf('GAME-PS3') != -1) ? 1 : 0);
var isWinGame      = ((__ua.indexOf('GAME-WIN') != -1) ? 1 : 0);
var isPS4NF        = (isPS4Launcher || isPS4Game);
var isPS3NF        = (isPS3Launcher || isPS3Game);
var isWinNF        = (isWinLauncher || isWinGame);
var isInGame       = (isPS4Game || isPS3Game || isWinGame);
var isLauncher     = (isPS4Launcher || isPS3Launcher || isWinLauncher);
var isHD           = ((__ua.indexOf('HD') != -1) ? 1 : 0);
var isSD           = ((__ua.indexOf('SD') != -1) ? 1 : 0);
/*
*
* CONSOLE Full Browser
*
*/
var isPS3Browser   = (__ua.toUpperCase().indexOf('PLAYSTATION 3') != -1) ? 1 : 0;
var isPS4Browser   = (__ua.toUpperCase().indexOf('PLAYSTATION 4') != -1) ? 1 : 0;
var isPSVBrowser   = (__ua.toUpperCase().indexOf('PLAYSTATION VITA') != -1) ? 1 : 0;
var isSP           = (isiOS || isDroid);
var isNF           = (isLAUNCHER || isINGAME);
/*
*
* RETRO Browser
*
*/
var isRetroBrowser = (isIE7 || isIE8 || isPS3Browser || isPSVBrowser);
/*
*
* ONLOAD
*
*/


/**
window.onload = function(){
	checkBrowser();
}
/**/

function checkBrowser(){
	var clsName='',idName='';
	
	if(isPS4Browser){clsName = 'isPS4Browser';}
	else if(isRetroBrowser){clsName = 'isRetroBrowser';}
	else {clsName = 'isRecommendBrowser';}
	
	if(isNF){idName = 'NF';}
	else if(isSP){idName = 'SP';}
	else{idName = 'PC';}
	
	if(clsName){document.getElementsByTagName("body")[0].className = clsName;}
	if(idName=='NF'){document.getElementsByTagName("body")[0].style.fontSize = '16px';}
	if(idName){document.getElementsByTagName("body")[0].id = idName;}
	
	//aタグの調査
	var a = document.getElementsByTagName("a");
	for(var i=0; i<a.length; i++){
		var elm = a[i];
		if(elm.href.indexOf('www.dd-on.jp') != -1){
			if(isDebug){ a[i].href = elm.href.replace('www.dd-on.jp','debug-www.dd-on.net');}
			else if(isStage){ a[i].href = elm.href.replace('www.dd-on.jp','stage-www.dd-on.net');}
		}
		if(elm.href.indexOf('members.dd-on.jp')!= -1){
			if(isDebug){ a[i].href = elm.href.replace('members.dd-on.jp','debug-members.dd-on.net');}
			else if(isStage){ a[i].href = elm.href.replace('members.dd-on.jp','stage-members.dd-on.net');}
		}
	};
}

(function(trg,lis,func){
	try{trg.addEventListener(lis,func,false);}
	catch(e){trg.attachEvent('on'+lis,func);}
})(window,'load',function(){
	checkBrowser();
});

function addOnload(func) { 
	try { window.addEventListener("load", func, false);}
	catch (e) { window.attachEvent("onload", func); } 
} 

/*
*
* localPath
*
*/
var localPath;
if(isLocal){
	var s = __href.split('htdocs');
	localPath = s[0] + 'htdocs/';
}else{
	localPath = '/';
}


/*
*
* エージェントフィルター
*
*/
var _cssTxt = '';
if (isNF) {
	_cssTxt += '.consoleHide{display:none;}\n';
	_cssTxt += '.pcOnly{display:none;}\n';	
} else {
	_cssTxt += '.console-ingameOnly{display:none;}\n';
	_cssTxt += '.pcHide{display:none;}\n';
	_cssTxt += '.consoleOnly{display:none;}\n';
}


if(isInGame){_cssTxt += '.ingameHide{display:none;}\n';}
else{_cssTxt += '.ingameOnly{display:none;}\n';}

if(isLauncher){
	_cssTxt += '.launcherHide{display:none;}\n';
}
else{
	_cssTxt += '.consoleOnly{display:none;}\n';
	_cssTxt += '.launcherOnly{display:none;}\n';
}


if(isPS4NF){
	_cssTxt += '.nfPs4Hide{display:none;}\n';
	_cssTxt += '.nfPs3Only{display:none;}\n';
	_cssTxt += '.nfWinOnly{display:none;}\n';
}else if(isPS3NF){
	_cssTxt += '.nfPs3Hide{display:none;}\n';
	_cssTxt += '.nfPs4Only{display:none;}\n';
	_cssTxt += '.nfWinOnly{display:none;}\n';
}else if(isWinNF){
	_cssTxt += '.nfWinHide{display:none;}\n';
	_cssTxt += '.nfPs4Only{display:none;}\n';
	_cssTxt += '.nfPs3Only{display:none;}\n';
}


if (isPS3Browser) {
	_cssTxt += '.playstation3Hide{display:none;}\n';
} else {
	_cssTxt += '.playstation3Only{display:none;}\n';
}
if (isPS4Browser) {
	_cssTxt += '.playstation4Hide{display:none;}\n';
} else {
	_cssTxt += '.playstation4Only{display:none;}\n';
}
if (isPSVBrowser) {
	_cssTxt += '.playstationVitaHide{display:none;}\n';
} else {
	_cssTxt += '.playstationVitaOnly{display:none;}\n';
}
if (isSP) {
	_cssTxt += '.spHide{display:none;}\n';
} else {
	_cssTxt += '.spOnly{display:none;}\n';
}
if (isiOS) {
	_cssTxt += '.iosHide{display:none;}\n';
} else {
	_cssTxt += '.iosOnly{display:none;}\n';
}
if (isDroid) {
	_cssTxt += '.droidHide{display:none;}\n';
} else {
	_cssTxt += '.droidOnly{display:none;}\n';
}

document.write('<style type="text/css">' + _cssTxt + '</style>');


/* ===================================================================================================
*
* Youtubeの埋め込み
*
=================================================================================================== */
function setYoutubeMovie(id,arr){
	if(!isNF){
		var query='';
		if(arr){
			for(var i in arr){
				query+='&';
				query+=i + '='+ arr[i];
			}
		}
		var elm = '<div class="youtubeBox">';
		elm  += '<iframe src="//www.youtube.com/embed/'+ id +'?version=3&amp;fs=1&amp;showinfo=0&amp;rel=0&amp;wmode=transparent&amp;autoplay=0&amp;iv_load_policy=3'+query+'" frameborder="0" scrolling="no" allowtransparency="true"></iframe>';
		elm  += '</div>';
		document.write(elm);
	}
}

/**

isDebug
isStage

isLocal
isiOS
isDroid
isSP
isLAUNCHER
isINGAME
isNF

isHD
isSD

isPS3Browser
isPS4Browser
isPSVBrowser

isSP
isNF

/**/
/**
■win
インゲーム/Win/HD ： TEST-Viewer-GAME-WIN-HD/1.0
ランチャー/Win/HD ： TEST-Viewer-LAUNCHER-WIN-HD/1.0
インゲーム/Win/SD ： TEST-Viewer-GAME-WIN-SD/1.0
ランチャー/Win/SD ： TEST-Viewer-LAUNCHER-WIN-SD/1.0
■PS3
インゲーム/PS3/HD ： TEST-Viewer-GAME-PS3-HD/1.0
ランチャー/PS3/HD ： TEST-Viewer-LAUNCHER-PS3-HD/1.0
インゲーム/PS3/SD ： TEST-Viewer-GAME-PS3-SD/1.0
ランチャー/PS3/SD ： TEST-Viewer-LAUNCHER-PS3-SD/1.0
■PS4
インゲーム/PS4/HD ： TEST-Viewer-GAME-PS4-HD/1.0
ランチャー/PS4/HD ： TEST-Viewer-LAUNCHER-PS4-HD/1.0
インゲーム/PS4/SD ： TEST-Viewer-GAME-PS4-SD/1.0
ランチャー/PS4/SD ： TEST-Viewer-LAUNCHER-PS4-SD/1.0
/**/

/*
*
* TRACE
*
*/
function trace(o){
	try{
		console.dir(o);
	}catch(e){
		//console.log(o);
	}
}