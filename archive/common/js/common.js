/*
*
* JavaScript Document js/common.js
*
*/
var tool;
$(function(){

	/* * pageTopボタンの挿入 */
	var dir = location.href.split("/");
	var name = dir[4];
	if(name!='special'){
		if(!isNF || !isSP){
			$('body').append('<div id="pageTopBtn"><div class="_parts_ui_pageTop"><a href="#">ページTOP</a></div></div>');
			$('#pageTopBtn').click(function(){
				$('html, body').animate({scrollTop:0},'slow');
				return false;
			});
			$(window).scroll(function(){
				var n = $(this).scrollTop();
				if(n > 150){$('#pageTopBtn').css('right','10px');}
				else {$('#pageTopBtn').css('right','-120px');}
			});
		}
	}

	/* グローバルメニューの制御 */
	setGlobalNavi();

	/* 左メニューバナー　スマホ */
	$('#spMenuBanner').html($('#left-banner').html());
	$('#spMenuBanner2').html($('#ft-banner').html());

	/* スマホ用グローバルナビの作成 */
	if(isSP){
		elm='';
		elm += '<div id="spGlobalnavi"><div class="spGlobalnaviInr"><ul class="_parts_header_spGlobalnavi">';
		elm += '<li class="spG_members"><a href="/"><div class="spG_icon"></div><p>メンバーサイト</p></a></li>';
		elm += '<li class="spG_lestanianews"><a href="/lestanianews/top"><div class="spG_icon"></div><p>レスタニア<br/>ニュース</p></a></li>';
		elm += '<li class="spG_manual"><a href="/manual/"><div class="spG_icon"></div><p>マニュアル</p></a></li>';
		elm += '<li class="spG_shop"><a href="/shop/payment/stone/top"><div class="spG_icon"></div><p>ショップ</p></a></li>';
		elm += '<li class="spG_my"><a href="/my/ss/public"><div class="spG_icon"></div><p>マイページ</p></a></li>';
		elm += '</ul>';
		elm += '</div></div>';
		$('body').append(elm);
	}

	/* フッターの読み込み */
	if($('#footerContents')){
		$.ajax({
			type: 'GET',
			url: '/component/base/footerContents.html',
			dataType: 'html',
			async: false,
			success: function(html){
				var footContents = String(html).split('<!--###loadContents###-->');
				$('#footerContents').html(footContents[1]);
			}
		});
	}

	/* ヘッダーｎお読み込み */
	if($('#headerContents')){
		$.ajax({
			type: 'GET',
			url: '/component/base/headerContents.html',
			dataType: 'html',
			async: false,
			success: function(html){
				var headContents = String(html).split('<!--###loadContents###-->');
				$('#headerContents').html(headContents[1]);
				setGlobalNavi();
				/* クリックイベントのGA取得 */
				setClickGA();
				try{setPankuzu();}
				catch(error){}
			}
		});
	}

	/* レフトカラムｎお読み込み */
	if($('#leftClm')){
		var dir = location.href.split("/");
		var name = dir[3];
		if(name=='shop' || name=='lestanianews' || name=='manual' || name=='my' || name.indexOf('search')!=-1){
			/* サイドメニューの調整*/
			setSlideMenu();
			minHeigth();
			return false;
		}
		$.ajax({
			type: 'GET',
			url: '/component/members/menu.html',
			dataType: 'html',
			async: false,
			success: function(html){
				var headContents = String(html).split('<!--###loadContents###-->');
				$('#leftClm').html(headContents[1]);
				/* サイドメニューの調整*/
				setSlideMenu();
				minHeigth();
				setLeftClmClickTranking();
			}
		}).responseText;
	}

	/* メンテナンス時の確認と処理 */
	var cookieValu = getCookie('DDONmaintenance');
	if(cookieValu!='visited'){
		$.ajax({
			type: 'GET',
			url: '/maintenance/advertising',
			dataType: 'json',
			async: false,
			success: function(data){
				//data['ret'] =1;
				if(data['ret']){
					setCookie('DDONmaintenance', 'visited');
					$.ajax({
						type: 'GET',
						url: '/info/m_window/m_window.html',
						dataType: 'html',
						success: function(data){
							var contents = String(data).split('<!--###loadContents###-->')[1];
							$('body').append(contents);
							$('#maintenanceWindow .bg').click(function(){
								maintenanceWindowClose();
							});
							$('#maintenanceWindow .close').click(function(){
								maintenanceWindowClose();
							});
							maintenanceWindowClose = function(){
								$('#maintenanceWindow').fadeOut();
								$('#maintenanceWindow .body').css('bottom','-200px');
							}
							setTimeout(function() {
								$('#maintenanceWindow .body').css('bottom','0px');
							}, 1000);

						}
					});
				}

			}
		});
	}

	var visitedCookie = checkToVisitedCookie();
	if(visitedCookie==1){
		$('#leftClm').addClass('beginnerUser');
		try{$('#leftClm ._banner_beginner a').html($('#leftClm ._banner_beginner a').html() + '【biggner】');}catch(e){}
	}
	else{
		$('#leftClm').addClass('seniorUser');
		try{$('#leftClm ._banner_beginner a').html($('#leftClm ._banner_beginner a').html() + '【senior】');}catch(e){}
	}
});


/* ===================================================================================================
*
* leftClm と MainClm の高さを併せる
*
=================================================================================================== */
var minHeigth = function(){
	var leftClm = $('#leftClm');
	var mainClmInr = $('#MainClm ._parts_box');
	if($('#MainClm ._parts_box').hasClass('minHeight')){
		$('#MainClm > ._parts_box').css('min-height',leftClm.height() + 'px');
	}
}


/* ===================================================================================================
*
* 追従ナビ
*
=================================================================================================== */
var fMenu = (function(target){
	"use strict";
	var fMenu = function(target){
		this.stage    = target;
		this.topBoder = 269;
		this.navH     = 970;
		this.myWindow = $(window);
		this.footer   = $('#footerContents');
		this.init();
	}
	var cls = fMenu.prototype;
	/**
	 * init
	 * @
	 */
	cls.init = function(){
		var scope = this;
		$(window).scroll(function(){scope.check($(this).scrollTop());});
	}
	/**
	 * check
	 * @int 現在のスクロール位置
	 */
	cls.check = function(int){
		var stage,topBoder,bottomBoder,h,hs,navH,flag;
		h           = this.myWindow.height();
		navH        = this.navH;
		stage       = this.stage;
		flag        = (h < navH)? 1 : 0;
		hs          = (flag)? navH - h : 0;
		bottomBoder = this.footer.offset().top - navH - 95 + hs;
		if(stage.css('position')!='fixed'){hs=0;}
		topBoder    = this.topBoder + hs;
		if(int < topBoder + 0){stage.css({'position':'absolute','top':'10px','bottom':'inherit'});}
		else if( topBoder < int && int < bottomBoder){
			if(!flag){stage.css({'position':'fixed','left':'auto','top':'10px','bottom':'inherit'});}
			else{if(topBoder + (navH - h) < int){stage.css({'position':'fixed','left':'auto','top':'inherit','bottom':'170px'});}}
		}
		else if(bottomBoder < int){stage.css({'position':'absolute','top':'inherit','bottom':'250px'});}
	}
	return fMenu;
})();


/* ===================================================================================================
*
* スライドメニューの調整
*
=================================================================================================== */
var setSlideMenu = function(){

	if(!isRetroBrowser){
		var elm = '<div id="spMenuLeft"><div class="slidemenu-body"><div class="slidemenu-content">';
		elm += $('#leftClm').html();
		elm += '<div id="spMenuBanner" style="padding:0 0 5px"></div>';
		elm += '<div id="spMenuBanner2" style="padding:0 0 15px"></div>';
		elm += '</div></div></div>';

		if($('#spMenuLeft')){
			$('#spMenuLeft').remove();
		}

		$('body').append(elm);

		try{
			var spSlideMenuLeft = SpSlidemenu({
				main : '#wrap',
				button: '.menuLeft',
				slidemenu : '#spMenuLeft',
				direction: 'left'
			});

			if($('#COGAccount').length!=0){
				/**/
				var elm2 = '<div id="spMenuRight"><div class="slidemenu-body"><div class="slidemenu-content">';
				elm2 += $('#COGAccount').html();
				elm2 += '</div></div></div>';
				$('body').append(elm2);

				var spSlideMenuRight  = SpSlidemenu({
					main : '#wrap',
					button: '.menuRightBtn',
					slidemenu : '#spMenuRight',
					direction: 'right'
				});

				$('#spMenuRight .myList-switchCharacter').html(
				'<a href="/mypage/characterselect"><p><span class="icon"></span>キャラクター切り替え</p></a>'
				);

				spSlideMenuRight.slideOpenEndCallback = function(){
					$('#spGlobalnavi').hide();
					floatingFlag = false;
				}
				spSlideMenuRight.slideCloseEndCallBack = function(){
					$('#spGlobalnavi').fadeIn(200);
					floatingFlag = true;
				}
			}
			/**/

			spSlideMenuLeft.slideOpenEndCallback = function(){
			//spSlideMenuLeft.slideOpenEndCallback = function(){
				$('#spGlobalnavi').hide();
				floatingFlag = false;
			}

			spSlideMenuLeft.slideCloseEndCallBack = function(){
			//spSlideMenuLeft.slideCloseEndCallBack = function(){
				$('#spGlobalnavi').fadeIn(200);
				floatingFlag = true;
			}

			$(window).resize(function(){
				spSlideMenuLeft.slideClose();
				try{
				spSlideMenuRight.slideClose();
				}catch(e){};
			});
		}
		catch(error){};
	}

}

/* ===================================================================================================
*
* グローバルメニューの制御
*
=================================================================================================== */
setGlobalNavi = function(){
	$('#globalnavi-members , #globalnavi-lestanianews , #globalnavi-manual , #globalnavi-shop , #globalnavi-mypage').hover(
		function(){
			var name = $(this)[0].id.replace('globalnavi-','');
			var target = $('.subnavi-' + name);
			target.find('.suvnavi_box').each(function(index, element) {$(element).hide();});
			$('#subnavi').find('.subnavi-body').each(function(index, element) {$(element).hide();});
			$('#subnavi').find('.subnavi_box').each(function(index, element) {$(element).hide();});

			if(name=="mypage"){
				var d = $(this).find(".mypageBox-in");
				if(!d.length){return false;}
			}
			$('#subnavi').show();
			target.show();
			try{
				target.find('.subnavi-body').show();
			}catch(e){}
			$('#subnavi_bg').show();
		},
		function(){}
	);

	$('.subnavi-body li').hover(
		function(){
			var to = $(this).position().top;
			var name = $(this)[0].id.replace('subnavi_li-','');
			$(this).parent().find('li').each(function(index, element) {
				var name = $(element)[0].id.replace('subnavi_li-','');
				$('#subnavi-'+name).hide();
				$('.subnavi_box').hide();
			});
			$('#subnavi-'+name).css({'top':to+'px'});
			$('#subnavi-'+name).show();
		},
		function(){}
	);

	/**
	$('.sub_navi-child li').hover(
		function(){
			if($(this)[0].id){
				var to = $(this).position().top;
				var name = $(this)[0].id.replace('subsubnavi_li-','');
				$(this).parent().find('li').each(function(index, element) {
					var name = $(element)[0].id.replace('subsubnavi_li-','');
					$('#subsubnavi-' + name).hide();
				});
				$('#subsubnavi-'+name).css({'top':to+'px'});
				$('#subsubnavi-'+name).show();
			}
		},
		function(){}
	);
	/**/

	$('#subnavi_li-PS3 , #subnavi_li-PS4 , #subnavi_li-Windows').click(function(){
		var cookie_value = $(this)[0].id.replace('subnavi_li-','');
		setCookie('DDONmanual',cookie_value);
		location.href = $(this).find('a')[0].href;
		return false;
	});

	$('#subnavi_bg').hover(
		function(){
			$('#subnavi').hide();
			$('.subnavi_box').hide();
			$('#subnavi_bg').hide();
		},
		function(){}
	);

	$('#header').hover(
		function(){$('#subnavi').hide();},
		function(){}
	);
}


/* ===================================================================================================
*
* クリックイベントのGA取得
*
=================================================================================================== */
setLeftClmClickTranking = function(){
	$('#leftClm a').click(function(){
		var lbl_str = $(this)[0].innerHTML ;
		trackEvent('左メニュー' , 'クリック' , lbl_str);
	});
}
setClickGA = function(){

	//フッター
	$('#footer a').click(function(){
		var lbl_str = $(this)[0].innerHTML;
		trackEvent('フッター' , 'クリック' , lbl_str);
	});

	$('#header a').click(function(){
		var lbl_str='';
		if($(this).find('img').length){lbl_str = $(this).find('img')[0].alt;}
		else{lbl_str = $(this)[0].innerHTML;}
		trackEvent('ヘッダー' , 'クリック' , lbl_str);
	});

	$('._parts_ui_breadcrumb a').click(function(){
		var lbl_str = $(this)[0].innerHTML ;
		trackEvent('ぱんくず' , 'クリック' , lbl_str);
	});

}


/* ===================================================================================================
*
* tool
*
=================================================================================================== */
tool = function(){this.init();}
tool.prototype.init = function(){}
tool.prototype.setGlobalActive = function(cls){
	$('#globalnavi-'+ cls + ' a').addClass('active');
	$('.spG_'+ cls).addClass('active');
}
tool.prototype.setActive = function(cls){
	$('#leftClm .' + cls + ' a').each(function(index, element) {if(index==0){$(element).addClass('active');}});
	$('#spMenuLeft .' + cls + ' a').each(function(index, element) {if(index==0){$(element).addClass('active');}});
}
tool.prototype.setSubmenuActive = function(cls,subcls){
	var target = $('#leftClm .' + cls + ' .'+ subcls + ' a');
	target.addClass('select');
	target.parent().parent().parent().show();
	var sptarget = $('#spMenuLeft .' + cls + ' .'+ subcls + ' a');
	sptarget.addClass('select');
	sptarget.parent().parent().parent().show();
}
tool.prototype.setPankuzu = function(arr){
	var elm='';
	elm += '<ul>';
	for(var i in arr){
		elm += (i == 0) ? '<li class="fast">':'<li>';
		elm += (arr[i][0]!='')? '<a href="'+ arr[i][0] +'">' + arr[i][1] + '</a>' : arr[i][1];
		elm += '</li>'
	}
	elm += '</ul>';
	$('#pankuzu').html(elm);
}
tool = new tool();

/* ===================================================================================================
*
* Cookieの制御
*
=================================================================================================== */
function getCookie(name) {
	if (!name || !document.cookie) return;
	var cookies = document.cookie.split("; ");
	for (var i = 0; i < cookies.length; i++) {
		var str = cookies[i].split("=");
		if (str[0] != name) continue;
		return unescape(str[1]);
	}
	return;
}
function setCookie(name, value, domain, path, expires, secure) {
	if (!name) return;
	var str = name + "=" + escape(value);

	if (domain) {
		if (domain == 1) domain = location.hostname.replace(/^[^\.]*/, "");
		//str += "; domain=" + domain;
	}
	if (path) {
		/*
		if (path == 1) path = location.pathname;
		str += "; path=" + path;
		*/
		//str += "; path=/";
	}

	str += "; path=/";

	if (expires) {
		var nowtime = new Date().getTime();
		expires = new Date(nowtime + (60 * 1000 * 60 * expires));
		expires = expires.toGMTString();
		str += ";expires=" + expires;
	}
	if (secure && location.protocol == "https:") {
		str += "; secure";
	}

	document.cookie = str;
}

/* ===================================================================================================
*
* 訪問者判別用Cookie
* 1:biggner 2,3:Senior
*
=================================================================================================== */
function checkToVisitedCookie(){
	var cookieA,cookieB,value;
	var msecPerMinute = 1000 * 60;
	var msecPerHour   = msecPerMinute * 60;
	var msecPerDay    = msecPerHour * 24;
	var daysBeginner  = 14 * 24;
	var daysSenior    = 30 * 24;
	var daysDormant   = 60 * 24;
	var saveCookie = function(name , value , time){setCookie(name, value , '' , '' , time , '');}
	cookieA = getCookie('DDONBeginner-A');
	cookieB = getCookie('DDONBeginner-B');
	var dt = new Date();
	var today = dt.getMonth()+1 + '/' + dt.getDate() + '/' + dt.getFullYear();
	var today = dt.toISOString();
	if(cookieA){
		if(cookieB){
			var interval       = new Date().getTime() - new Date(cookieA).getTime();
			var interval_days  = Math.floor(interval / msecPerDay );
			var interval_hours = Math.floor(interval / msecPerHour );
			if(interval_days >= 14){
				value = 2;
				saveCookie('DDONBeginner-A' , cookieA , daysSenior);
				saveCookie('DDONBeginner-B' , today   , daysDormant);
			}
			else{
				value = 1;
				saveCookie('DDONBeginner-A' , cookieA , daysBeginner);
				saveCookie('DDONBeginner-B' , today   , daysDormant);
			}
		}else{
			value = 1;
			saveCookie('DDONBeginner-B', today , '' , '' , daysDormant , '');
		}
	}else{
		value = 1;
		saveCookie('DDONBeginner-A', today , '' , '' , daysBeginner , '');
		saveCookie('DDONBeginner-B', today , '' , '' , daysDormant , '');
	}
	return value;
}


/* ===================================================================================================
*
* 絶対パス
*
=================================================================================================== */
function getAbsPath(rel, base){
	if (base) {
		var _tmp = $('<iframe style="display:none; position:fixed; left:-9999px; top:-9999px; "></iframe>');
		$(document.body).prepend(_tmp);
		var _doc = _tmp[0].contentWindow.document;
		_doc.open();
		_doc.write('<head><base href="'+base+'" \/><\/head><body><a href="'+rel+'"><\/a><\/body>');
		_doc.close();
		var ret = _doc.getElementsByTagName('a')[0].href;
		_tmp.remove();
		_tmp = null;
		return ret;
	} else {
		return $("<a>").attr("href", rel).get(0).href;
	}
}

/* ===================================================================================================
*
* トレジャーズロット性能(武器)用
*
=================================================================================================== */
function setIotList(arr,star){
	var itemElm = '<ul>';
	for(var i in arr){
		var lot = arr[i];
		itemElm+='<li><div class="_parts_informationArticle"><div class="_parts_ui_item_date item_date"><div class="detail_itemIcon">';
		itemElm+='<img src="/common/img/item/bg/'+lot['icon_back']+'" width="64" height="64" />';
		itemElm+='<img src="../../img/payment/'+lot['icon_name']+'" width="64" height="64" />';
		if(lot['icon_grade']){if(lot['icon_grade']!=''){itemElm+='<img src="../../img/payment/'+lot['icon_grade']+'" width="64" height="64" />';}}
		itemElm+='</div><div class="detail_date_area"><ul>';
		itemElm+='<li class="region_name">'+lot['region_name']+'</li><li class="item_name">'+ i +'</li><li class="category_name">'+lot['category_name']+'</li>';
		var physicalElement=(lot['physical_element']!='') ? 'element'+lot['physical_element'] : '';
		var magicElement   =(lot['magic_element']!='') ? 'element'+lot['magic_element'] : '';
		itemElm+='<li class="item_param"><dl class="physical_attack"><dt>物理攻撃力<div class="_parts_icon_element '+ physicalElement +'"></div></dt><dd>'+lot['physical_attack']+'</dd></dl>';
		itemElm+='<dl class="magic_attack"><dt>魔法攻撃力<div class="_parts_icon_element '+magicElement+'"></div></dt><dd>'+lot['magic_attack']+'</dd></dl></li></ul></div>';
		itemElm+='<div class="item_date_detail mb10"><div class="exObi">Item Rank <span>'+lot['item_rank']+'</span></div>';
		itemElm+='<div class="job_name">'+lot['job_name']+'<div class="job_level">'+lot['job_level']+'</div></div>';
		itemElm+='<div class="ttl_gold">STATUS</div><div class="_parts_ui_statusList"><ul>';
		for(var k in lot['status']){
			if(lot['status'][k]=='none'){itemElm+='<li class="single"><dl><dt>　</dt><dd><span>　</span></dd></dl></li>';}
			else{itemElm+='<li class="single"><dl><dt>'+ k +'</dt><dd><span>'+lot['status'][k]+'</span></dd></dl></li>';};
		}
		itemElm+='</ul></div></div></div></div></li>';
	}
	itemElm+='</ul>'
	document.write(itemElm);
};

/* ===================================================================================================
*
* トレジャーズロット性能(防具)用
*
=================================================================================================== */
function setArmorList(arr,star){
	var itemElm = '<ul>';
	for(var i in arr){
		var lot = arr[i];
		itemElm+='<li><div class="_parts_informationArticle"><div class="_parts_ui_item_date item_date"><div class="detail_itemIcon">';
		itemElm+='<img src="/common/img/item/bg/'+lot['icon_back']+'" width="64" height="64" />';
		itemElm+='<img src="../../img/payment/'+lot['icon_name']+'" width="64" height="64" />';
		if(lot['icon_grade']){if(lot['icon_grade']!=''){itemElm+='<img src="../../img/payment/'+lot['icon_grade']+'" width="64" height="64" />';}}
		itemElm+='</div><div class="detail_date_area"><ul>';
		itemElm+='<li class="region_name">'+lot['region_name']+'</li><li class="item_name">'+ i +'</li><li class="category_name">'+lot['category_name']+'</li>';
		var physicalElement=(lot['physical_element']!='') ? 'element'+lot['physical_element'] : '';
		var magicElement   =(lot['magic_element']!='') ? 'element'+lot['magic_element'] : '';
		itemElm+='<li class="item_param"><dl class="physical_attack"><dt>物理防御力<div class="_parts_icon_element '+ physicalElement +'"></div></dt><dd>'+lot['physical_attack']+'</dd></dl>';
		itemElm+='<dl class="magic_attack"><dt>魔法防御力<div class="_parts_icon_element '+magicElement+'"></div></dt><dd>'+lot['magic_attack']+'</dd></dl></li></ul></div>';
		itemElm+='<div class="item_date_detail mb10"><div class="exObi">Item Rank <span>'+lot['item_rank']+'</span></div>';
		itemElm+='<div class="job_name">'+lot['job_name']+'<div class="job_level">'+lot['job_level']+'</div></div>';
		itemElm+='<div class="ttl_gold">STATUS</div><div class="_parts_ui_statusList"><ul>';
		for(var k in lot['status']){
			if(lot['status'][k]=='none'){itemElm+='<li class="single"><dl><dt>　</dt><dd><span>　</span></dd></dl></li>';}
			else{itemElm+='<li class="single"><dl><dt>'+ k +'</dt><dd><span>'+lot['status'][k]+'</span></dd></dl></li>';};
		}
		itemElm+='</ul></div></div></div></div></li>';
	}
	itemElm+='</ul>'
	document.write(itemElm);
};

/* ================================================================================
 *
 * 追従メニュー
 *
 ================================================================================ */

var fMenu = (function(target){
	"use strict";
	var fMenu = function(target){
		this.stage    = target;
		this.topBoder = 269;
		this.navH     = 810;
		this.myWindow = $(window);
		this.footer   = $('#footerContents');
		this.init();
	}
	var cls = fMenu.prototype;
	/**
	 * init
	 * @
	 */
	cls.init = function(){
		var scope = this;
		$(window).scroll(function(){scope.check($(this).scrollTop());});
	}
	/**
	 * check
	 * @int 現在のスクロール位置
	 */
	cls.check = function(int){
		var stage,topBoder,bottomBoder,h,hs,navH,flag;
		h           = this.myWindow.height();
		navH        = this.navH;
		stage       = this.stage;
		flag        = (h < navH)? 1 : 0;
		hs          = (flag)? navH - h : 0;
		bottomBoder = this.footer.offset().top - navH - 95 + hs;
		if(stage.css('position')!='fixed'){hs=0;}
		topBoder    = this.topBoder + hs;
		if(int < topBoder + 0){stage.css({'position':'absolute','top':'10px','bottom':'inherit'});}
		else if( topBoder < int && int < bottomBoder){
			if(!flag){stage.css({'position':'fixed','left':'auto','top':'10px','bottom':'inherit'});}
			else{if(topBoder + (navH - h) < int){stage.css({'position':'fixed','left':'auto','top':'inherit','bottom':'170px'});}}
		}
		else if(bottomBoder < int){stage.css({'position':'absolute','top':'inherit','bottom':'250px'});}
	}
	return fMenu;
})();
