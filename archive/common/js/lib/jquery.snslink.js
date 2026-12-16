// JavaScript Document
/**
* シェアリンクタグ用 jQuery plugin ver 1.1
* $(セレクタ).twlink({msg:"メッセージ文"});
* $(セレクタ).fblink({url:"サイトＵＲＬ"});
* $(セレクタ).lnlink({url:"サイトＵＲＬ", title:"サイトタイトル", msg:"メッセージ文"});
* $(セレクタ).mxlink({url:"サイトＵＲＬ", key:"mixiキー"});
**/

(function($){
	
	$.fn.twlink = function(opt){
		var opt = $.extend({msg:""}, opt);
		
		return this.each(function(i){
			if (opt.msg != "") $(this).attr("href", "https://twitter.com/intent/tweet?source=webclient&text=" + encodeURIComponent(opt.msg))
		});
	};
	
	$.fn.fblink = function(opt){
		var opt = $.extend({url:""}, opt);
		
		return this.each(function(i){
			if (opt.url != "") $(this).attr("href", "http://www.facebook.com/sharer.php?u=" + encodeURIComponent(opt.url))
		});
	};
	
	$.fn.mxlink = function(opt){
		var opt = $.extend({url:"", key:""}, opt);
		
		return this.each(function(i){
			if ((opt.msg != "") && (opt.key != "")) {
				$(this).attr("href", "javascript:void(0);");
				$(this).attr("onclick", "window.open('http://mixi.jp/share.pl?u=" + encodeURIComponent(opt.url) + "&k=" + opt.key + "','share',['width=632','height=456','location=yes','resizable=yes','toolbar=no','menubar=no','scrollbars=no','status=no'].join(','));");
			}
		});
	};
	
	$.fn.lnlink = function(opt){
		var opt = $.extend({url:"", title:"", msg:""}, opt);
		
		return this.each(function(i){
			if (opt.msg != "") {
				$(this).attr("href", "http://line.me/R/msg/text/?" + encodeURIComponent(opt.msg));
			} else if (opt.url != "") {
				$(this).attr("href", "http://line.me/R/msg/text/?" + encodeURIComponent(opt.title) + "%0D%0A" + encodeURIComponent(opt.url));
			}
		});
	};
})(jQuery);