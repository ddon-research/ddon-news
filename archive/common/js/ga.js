/*
 * javascript Document  ga.js
 */
 
 
(function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
	(i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
	m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
})(window,document,'script','//www.google-analytics.com/analytics.js','ga');
ga('create', 'UA-57858717-3','auto', {'allowLinker': true});
ga('require', 'linkid', 'linkid.js');
ga('require', 'displayfeatures');
ga('send', 'pageview');
 

/*
 * pageView
 */
function trackPageView(uri_str, title_str){
	//trace('GA : ページビュー送信 = ' + 'uri_str(' + uri_str+') title('+ title_str +')');
	uri_str = String(uri_str);
	title_str = String(title_str);
	try{ga('send', 'pageview', {'page':uri_str, 'title':title_str});}catch(e){}
	
	if (String(location.host).toLowerCase().indexOf('members.dd-on.jp') === -1) {
		trace("ga('send', 'pageview', {'page':'"+uri_str+"', 'title':'"+title_str+"'});");
	}
}
/*
 * event
 */
function trackEvent(cat_str, act_str, lbl_str, val_int , flag){
	//trace('GA : イベント送信 = ' + 'カテゴリー(' + cat_str+') アクション('+ act_str +') ラベル('+ lbl_str +') 値('+ val_int +') 離脱('+ flag +')');
	cat_str = String(cat_str);
	act_str = String(act_str);
	lbl_str = String(lbl_str);
	val_int = (isNaN(val_int))?null:val_int;
	try{ga('send', 'event', cat_str, act_str, lbl_str, val_int);}catch(e){}
	
	if (String(location.host).toLowerCase().indexOf('members.dd-on.jp') === -1) {
		trace("ga('send', 'event', '"+ cat_str +"', '"+ act_str +"', '"+lbl_str+"' , '"+val_int+"');");
	}
}