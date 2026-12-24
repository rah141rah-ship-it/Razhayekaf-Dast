import React, { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, View, Text, Pressable, StyleSheet, Switch, ActivityIndicator, TextInput, Linking, Animated, Easing } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { StatusBar } from "expo-status-bar";
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from "react-native-svg";
import { tarotDeck, TarotCard } from "./src/tarot-data";
import { tarotSources, tarotEditorialMethod } from "./src/tarot-sources";
import { tarotTraditionalMeanings } from "./src/tarot-traditional-meanings";

type DrawnCard = TarotCard & { isReversed: boolean; position: string };
type Reading = { id: string; date: string; mode: "single" | "three"; cards: DrawnCard[] };
const themes = [
 {id:"emerald",name:"زمردی",bg:"#071D18",panel:"#12382D",accent:"#D6B45D",text:"#F4F0E4"},
 {id:"midnight",name:"نیمه‌شب",bg:"#081629",panel:"#142D4B",accent:"#AFC9E8",text:"#F2F6FC"},
 {id:"ruby",name:"یاقوتی",bg:"#260D18",panel:"#4A192A",accent:"#E5B86B",text:"#FFF1F2"},
 {id:"ivory",name:"عاجی",bg:"#F4F0E6",panel:"#E6DDC9",accent:"#94702E",text:"#25231F"},
 {id:"cosmic",name:"کیهانی",bg:"#1A102B",panel:"#34204D",accent:"#C9B2F0",text:"#F7F1FF"},
 {id:"graphite",name:"گرافیتی",bg:"#17191B",panel:"#2B2F32",accent:"#C98C65",text:"#F2F2F0"}
];
const positions = ["گذشته","اکنون","مسیر پیش‌رو"];

const artStyles = [
 {id:"classic",name:"کلاسیک",description:"حال‌وهوای سنتی و نمادهای شناخته‌شده",accent:"#D6B45D",surface:"#E8D8B5",ink:"#3B2A1B"},
 {id:"miniature",name:"نگارگری ایرانی",description:"نقوش اسلیمی، تذهیب و رنگ‌های لاجوردی",accent:"#E4B85A",surface:"#153A59",ink:"#F5E7C5"},
 {id:"fantasy",name:"فانتزی کیهانی",description:"نورهای جادویی، آسمان ستاره‌ای و رنگ‌های عمیق",accent:"#C9B2F0",surface:"#211538",ink:"#F4EFFF"},
 {id:"minimal",name:"مینیمال",description:"ترکیب‌بندی خلوت و خطوط هنری",accent:"#C99B67",surface:"#17191B",ink:"#F5E8D6"}
];


function TarotArtwork({card,style}:{card:TarotCard;style:typeof artStyles[number]}){
 const seed=card.id.split("").reduce((n,ch)=>n+ch.charCodeAt(0),0);
 const isMajor=card.group==="major";
 const rank=card.id.split("-")[1]||"major";
 const countMap:Record<string,number>={ace:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,page:1,knight:2,queen:3,king:4};
 const count=countMap[rank]||1;
 const motifColor=style.accent;
 const bg=style.surface;
 const points=Array.from({length:8},(_,i)=>{const a=(Math.PI*2*i)/8+(seed%7)*0.08;const r=i%2===0?57:43;return (150+Math.cos(a)*r)+","+(83+Math.sin(a)*r);}).join(" ");
 return <Svg width="100%" height={174} viewBox="0 0 300 174" style={{marginBottom:2}}>
  <Rect x="7" y="5" width="286" height="164" rx={style.id==="minimal"?3:14} fill={bg} stroke={motifColor} strokeWidth={style.id==="minimal"?0.8:1.5}/>
  {style.id!=="minimal"&&<Rect x="14" y="12" width="272" height="150" rx="9" fill="none" stroke={motifColor} strokeOpacity=".42"/>}
  {isMajor?<><Circle cx="150" cy="82" r="61" fill="none" stroke={motifColor} strokeWidth="1.2"/><Circle cx="150" cy="82" r="48" fill="none" stroke={motifColor} strokeDasharray={style.id==="miniature"?"1 3":"3 5"} strokeWidth="1.4"/><Polygon points={points} fill="none" stroke={motifColor} strokeWidth="2"/>{Array.from({length:12},(_,i)=>{const a=(Math.PI*2*i)/12+(seed%5)*0.1;return <Line key={i} x1={150+Math.cos(a)*65} y1={82+Math.sin(a)*65} x2={150+Math.cos(a)*76} y2={82+Math.sin(a)*76} stroke={motifColor} strokeWidth="1.5"/>;})}<SvgText x="150" y="94" textAnchor="middle" fontSize="36" fontWeight="bold" fill={motifColor}>{card.symbol}</SvgText></>:<>{Array.from({length:count},(_,i)=>{const cols=count>6?4:count>3?3:count;const rows=Math.ceil(count/cols);const x=150+(i%cols-(cols-1)/2)*38;const y=82+(Math.floor(i/cols)-(rows-1)/2)*37;return <g key={i}><Circle cx={x} cy={y} r={style.id==="minimal"?9:13} fill="none" stroke={motifColor} strokeWidth="1.8"/><SvgText x={x} y={y+5} textAnchor="middle" fontSize="15" fill={motifColor}>{card.symbol}</SvgText></g>;})}<Line x1="150" y1="20" x2="150" y2="39" stroke={motifColor}/><Line x1="150" y1="125" x2="150" y2="153" stroke={motifColor}/></>}
  {style.id==="miniature"&&<><Circle cx="27" cy="27" r="5" fill={motifColor}/><Circle cx="273" cy="27" r="5" fill={motifColor}/><Circle cx="27" cy="147" r="5" fill={motifColor}/><Circle cx="273" cy="147" r="5" fill={motifColor}/></>}
  {style.id==="fantasy"&&Array.from({length:18},(_,i)=>{const x=(seed*7+i*47)%270+15;const y=(seed*11+i*29)%145+14;return <Circle key={i} cx={x} cy={y} r={i%3===0?1.8:1} fill={motifColor} opacity=".7"/>;})}
 </Svg>;
}
const shuffle = <T,>(items:T[]) => { const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; };
export default function App(){
 const [themeId,setThemeId]=useState("emerald");
 const [artStyleId,setArtStyleId]=useState("classic");
 const [mode,setMode]=useState<"single"|"three">("single");
 const [reading,setReading]=useState<Reading|null>(null);
 const [deckOrder,setDeckOrder]=useState<number[]>(()=>shuffle(tarotDeck.map((_,i)=>i)));
 const [selectionActive,setSelectionActive]=useState(false);
 const [pickedIndices,setPickedIndices]=useState<number[]>([]);
 const shuffleAnim=useState(()=>new Animated.Value(0))[0];
 const [history,setHistory]=useState<Reading[]>([]);
 const [showHistory,setShowHistory]=useState(false);
 const [showDeck,setShowDeck]=useState(false);
 const [showSources,setShowSources]=useState(false);
 const [deckFilter,setDeckFilter]=useState<"all"|"major"|"minor">("all");
 const [deckSearch,setDeckSearch]=useState("");
 const [selectedCard,setSelectedCard]=useState<TarotCard|null>(null);
 const [settings,setSettings]=useState(false);
 const [speechOn,setSpeechOn]=useState(true);
 const [busy,setBusy]=useState(true);
 const theme=themes.find(t=>t.id===themeId)||themes[0];
 const artStyle=artStyles.find(s=>s.id===artStyleId)||artStyles[0];
 useEffect(()=>{(async()=>{try{const [t,h,s,a]=await Promise.all([AsyncStorage.getItem("tarot-theme"),AsyncStorage.getItem("tarot-history"),AsyncStorage.getItem("tarot-speech"),AsyncStorage.getItem("tarot-art-style")]);if(t&&themes.some(x=>x.id===t))setThemeId(t);if(a&&artStyles.some(x=>x.id===a))setArtStyleId(a);if(h){const parsed=JSON.parse(h);if(Array.isArray(parsed))setHistory(parsed.slice(0,40));}if(s==="false")setSpeechOn(false);}catch{}finally{setBusy(false);}})();},[]);
 const persistHistory=async(next:Reading[])=>{setHistory(next);await AsyncStorage.setItem("tarot-history",JSON.stringify(next));};
 const startShuffle=()=>{setReading(null);setPickedIndices([]);setSelectionActive(false);shuffleAnim.setValue(0);Animated.sequence([Animated.timing(shuffleAnim,{toValue:1,duration:260,useNativeDriver:true,easing:Easing.out(Easing.quad)}),Animated.timing(shuffleAnim,{toValue:-1,duration:260,useNativeDriver:true,easing:Easing.inOut(Easing.quad)}),Animated.timing(shuffleAnim,{toValue:1,duration:260,useNativeDriver:true,easing:Easing.inOut(Easing.quad)}),Animated.timing(shuffleAnim,{toValue:0,duration:220,useNativeDriver:true,easing:Easing.out(Easing.quad)})]).start(({finished})=>{if(finished){setDeckOrder(shuffle(tarotDeck.map((_,i)=>i)));setSelectionActive(true);}});};
 const pickCard=async(index:number)=>{if(!selectionActive||pickedIndices.includes(index))return;const next=[...pickedIndices,index];setPickedIndices(next);const needed=mode==="single"?1:3;if(next.length===needed){const selected=next.map((slot,i)=>{const card=tarotDeck[deckOrder[slot]];return {...card,isReversed:Math.random()<0.28,position:needed===1?"کارت راهنما":positions[i]};});const item:Reading={id:String(Date.now()),date:new Date().toLocaleDateString("fa-IR"),mode,cards:selected};setReading(item);setSelectionActive(false);setShowHistory(false);setShowDeck(false);setSelectedCard(null);await persistHistory([item,...history].slice(0,40));}};
 const speak=(card:DrawnCard)=>{if(!speechOn)return;Speech.stop();Speech.speak(card.name+". "+(card.isReversed?"معکوس. ":"مستقیم. ")+(card.isReversed?card.reversed:card.upright),{language:"fa-IR",rate:0.82,pitch:0.82});};
 const speakMeaning=(card:DrawnCard)=>{if(!speechOn)return;Speech.stop();Speech.speak(card.name+". "+(card.isReversed?"در حالت معکوس: ":"در حالت مستقیم: ")+(card.isReversed?card.reversed:card.upright),{language:"fa-IR",rate:0.82,pitch:0.82});};
 const chooseTheme=async(id:string)=>{setThemeId(id);await AsyncStorage.setItem("tarot-theme",id);};
 const chooseArtStyle=async(id:string)=>{setArtStyleId(id);await AsyncStorage.setItem("tarot-art-style",id);};
 const clearHistory=async()=>{await persistHistory([]);setReading(null);};
 const cardCount=useMemo(()=>tarotDeck.length,[]);
 const filteredDeck=useMemo(()=>tarotDeck.filter(card=>(deckFilter==="all"||card.group===deckFilter)&&(!deckSearch.trim()||(card.name+" "+card.en).toLowerCase().includes(deckSearch.trim().toLowerCase()))),[deckFilter,deckSearch]);
 if(busy)return <SafeAreaView style={[styles.center,{backgroundColor:theme.bg}]}><ActivityIndicator color={theme.accent}/><Text style={{color:theme.text,marginTop:12}}>در حال آماده‌سازی کارت‌ها…</Text></SafeAreaView>;
 return <SafeAreaView style={[styles.safe,{backgroundColor:theme.bg}]}>
  <StatusBar style={themeId==="ivory"?"dark":"light"}/>
  <ScrollView contentContainerStyle={styles.container}>
   <View style={styles.top}>
    <View><Text style={[styles.kicker,{color:theme.accent}]}>THE ART OF TAROT</Text><Text style={[styles.title,{color:theme.text}]}>رازهای تاروت</Text><Text style={[styles.subtitle,{color:theme.text}]}>۷۸ کارت برای تأمل، نمادشناسی و کشف زاویه‌های تازه</Text></View>
    <Pressable onPress={()=>{setSettings(!settings);setShowHistory(false);}} style={[styles.iconButton,{borderColor:theme.accent}]}><Text style={{color:theme.accent,fontSize:21}}>⚙</Text></Pressable>
   </View>
   <View style={[styles.hero,{backgroundColor:theme.panel,borderColor:theme.accent}]}>
    <Text style={[styles.heroSymbol,{color:theme.accent}]}>✧</Text>
    <Text style={[styles.heroTitle,{color:theme.text}]}>هر کارت، یک روایت</Text>
    <Text style={[styles.heroText,{color:theme.text}]}>کارت‌ها را با نیت تأمل انتخاب کن؛ تفسیرها بر پایه نمادها و سنت‌های تاروت هستند، نه پیش‌بینی قطعی آینده.</Text>
    <View style={styles.stats}><View><Text style={[styles.statNum,{color:theme.accent}]}>{cardCount}</Text><Text style={[styles.statLabel,{color:theme.text}]}>کارت کامل</Text></View><View><Text style={[styles.statNum,{color:theme.accent}]}>۲۲</Text><Text style={[styles.statLabel,{color:theme.text}]}>آرکانای کبیر</Text></View><View><Text style={[styles.statNum,{color:theme.accent}]}>۵۶</Text><Text style={[styles.statLabel,{color:theme.text}]}>آرکانای صغیر</Text></View></View>
   </View>
   {settings? <View style={[styles.panel,{backgroundColor:theme.panel}]}>
    <Text style={[styles.sectionTitle,{color:theme.text}]}>تنظیمات برنامه</Text><Text style={[styles.label,{color:theme.text}]}>انتخاب پوسته</Text>
    <Text style={[styles.label,{color:theme.text,marginTop:16}]}>سبک هنری کارت‌ها</Text>
    <Text style={[styles.smallNote,{color:theme.text,marginTop:5}]}>انتخاب سبک ذخیره می‌شود و در نمایش کارت‌ها اعمال خواهد شد.</Text>
    <View style={styles.themeRow}>{artStyles.map(s=><Pressable key={s.id} onPress={()=>chooseArtStyle(s.id)} style={[styles.themeChip,{backgroundColor:s.surface,borderColor:artStyleId===s.id?theme.accent:"#777",minWidth:"46%"}]}><Text style={{color:s.ink,fontSize:12,fontWeight:"800"}}>{s.name}{artStyleId===s.id?"  ✓":""}</Text><Text style={{color:s.ink,fontSize:9,marginTop:3}}>{s.description}</Text></Pressable>)}</View>
    <View style={styles.themeRow}>{themes.map(t=><Pressable key={t.id} onPress={()=>chooseTheme(t.id)} style={[styles.themeChip,{backgroundColor:t.bg,borderColor:themeId===t.id?theme.accent:"#777"}]}><Text style={{color:t.text,fontSize:12}}>{t.name}</Text></Pressable>)}</View>
    <View style={styles.switchRow}><Text style={[styles.label,{color:theme.text}]}>خواندن تفسیر با صدای فارسی</Text><Switch value={speechOn} onValueChange={async v=>{setSpeechOn(v);await AsyncStorage.setItem("tarot-speech",String(v));}} trackColor={{true:theme.accent,false:"#777"}}/></View>
    <Text style={[styles.smallNote,{color:theme.text}]}>صدای برنامه از موتور گفتار نصب‌شده روی گوشی استفاده می‌کند.</Text>
    <Pressable onPress={()=>setSettings(false)} style={[styles.action,{backgroundColor:theme.accent}]}><Text style={styles.actionText}>بازگشت</Text></Pressable>
   </View> : showHistory? <View style={[styles.panel,{backgroundColor:theme.panel}]}>
    <View style={styles.rowBetween}><Text style={[styles.sectionTitle,{color:theme.text}]}>تاریخچه فال‌ها</Text><Pressable onPress={()=>setShowHistory(false)}><Text style={{color:theme.accent}}>بستن</Text></Pressable></View>
    {history.length===0?<Text style={[styles.smallNote,{color:theme.text}]}>هنوز فالی ذخیره نشده است.</Text>:history.map(item=><Pressable key={item.id} onPress={()=>{setReading(item);setShowHistory(false);}} style={[styles.historyItem,{borderColor:theme.accent}]}><Text style={{color:theme.text,fontWeight:"700"}}>{item.mode==="single"?"فال تک‌کارت":"چیدمان سه‌کارت"} · {item.date}</Text><Text style={{color:theme.text,marginTop:5}}>{item.cards.map(c=>c.name+(c.isReversed?" (معکوس)":"")).join("  •  ")}</Text></Pressable>)}
    {history.length>0&&<Pressable onPress={clearHistory} style={[styles.secondaryAction,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>پاک‌کردن تاریخچه</Text></Pressable>}
   </View> : showSources? <View style={[styles.panel,{backgroundColor:theme.panel}]}>
    <View style={styles.rowBetween}><Text style={[styles.sectionTitle,{color:theme.text}]}>منابع و روش تفسیر</Text><Pressable onPress={()=>setShowSources(false)}><Text style={{color:theme.accent}}>بستن</Text></Pressable></View>
    <Text style={[styles.label,{color:theme.accent,marginBottom:8}]}>مرجع کلاسیک اصلی</Text>
    {tarotSources.map((source,index)=><View key={source.title} style={[styles.historyItem,{borderColor:theme.accent}]}>
      <Text style={{color:theme.text,fontWeight:"800"}}>{source.title}</Text>
      <Text style={{color:theme.text,marginTop:4,fontSize:12}}>{source.author} · {source.year}</Text>
      <Text style={[styles.smallNote,{color:theme.text,marginTop:5}]}>{source.role}</Text>
      <Pressable onPress={()=>Linking.openURL(source.url)} style={{marginTop:8}}><Text style={{color:theme.accent,fontWeight:"700"}}>مطالعه منبع اصلی ↗</Text></Pressable>
    </View>)}
    <Text style={[styles.label,{color:theme.accent,marginTop:14,marginBottom:8}]}>روش تدوین و بازبینی</Text>
    {tarotEditorialMethod.map((item,index)=><Text key={index} style={[styles.smallNote,{color:theme.text,marginBottom:8}]}>• {item}</Text>)}
    <View style={[styles.selectedCard,{borderColor:theme.accent,marginTop:10}]}>
      <Text style={{color:theme.accent,fontWeight:"900",marginBottom:6}}>وضعیت بازبینی</Text>
      <Text style={[styles.smallNote,{color:theme.text}]}>بازبینی اولیهٔ هر ۷۸ کارت انجام شد: برای هر کارت، یادداشت کوتاهی از مضمون تاریخی ویت (۱۹۱۱) به‌صورت جداگانه در دانشنامه آمده است. این یادداشت‌ها خلاصه و بازنویسی‌اند، نه ترجمه مستقیم؛ تفسیرهای امروزی برنامه نیز از آن‌ها جدا هستند.</Text>
    </View>
   </View> : showDeck? <View style={[styles.panel,{backgroundColor:theme.panel}]}>
    <View style={styles.rowBetween}><Text style={[styles.sectionTitle,{color:theme.text}]}>دانشنامه ۷۸ کارت</Text><Pressable onPress={()=>{setShowDeck(false);setSelectedCard(null);}}><Text style={{color:theme.accent}}>بستن</Text></Pressable></View>
    <TextInput value={deckSearch} onChangeText={setDeckSearch} placeholder="جست‌وجوی نام کارت…" placeholderTextColor={theme.text+"88"} style={[styles.searchInput,{color:theme.text,borderColor:theme.accent}]} />
    <View style={styles.modeRow}>{([{id:"all",label:"همه"},{id:"major",label:"آرکانای کبیر"},{id:"minor",label:"آرکانای صغیر"}] as const).map(item=><Pressable key={item.id} onPress={()=>setDeckFilter(item.id)} style={[styles.filterButton,{borderColor:theme.accent,backgroundColor:deckFilter===item.id?theme.accent:"transparent"}]}><Text style={{color:deckFilter===item.id?theme.bg:theme.text,fontSize:11,fontWeight:"700"}}>{item.label}</Text></Pressable>)}</View>
    {selectedCard? <View style={[styles.selectedCard,{borderColor:theme.accent}]}>
      <Text style={[styles.cardSymbol,{color:theme.accent}]}>{selectedCard.symbol}</Text><Text style={[styles.cardName,{color:theme.text}]}>{selectedCard.name}</Text><Text style={[styles.cardEnglish,{color:theme.text}]}>{selectedCard.en}</Text>
      <Text style={[styles.position,{color:theme.accent}]}>برداشت تاریخی در سنت ویت (۱۹۱۱)</Text><Text style={[styles.meaning,{color:theme.text}]}>{tarotTraditionalMeanings[selectedCard.id] || "برای این کارت یادداشت تاریخی جداگانه ثبت نشده است."}</Text>
      <Text style={[styles.position,{color:theme.accent}]}>معنای نمادین · مستقیم</Text><Text style={[styles.meaning,{color:theme.text}]}>{selectedCard.upright}</Text>
      <Text style={[styles.position,{color:theme.accent}]}>معنای نمادین · معکوس</Text><Text style={[styles.meaning,{color:theme.text}]}>{selectedCard.reversed}</Text>
      <Pressable onPress={()=>setSelectedCard(null)} style={[styles.secondaryAction,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>بازگشت به فهرست</Text></Pressable>
    </View>:filteredDeck.map(card=><Pressable key={card.id} onPress={()=>setSelectedCard(card)} style={[styles.deckItem,{borderColor:theme.accent}]}><Text style={{fontSize:20,color:theme.accent}}>{card.symbol}</Text><View style={{flex:1}}><Text style={{color:theme.text,fontWeight:"800"}}>{card.name}</Text><Text style={{color:theme.text,fontSize:10,opacity:.7}}>{card.en}</Text></View><Text style={{color:theme.accent}}>‹</Text></Pressable>)}
    <Text style={[styles.smallNote,{color:theme.text,marginTop:10}]}>{filteredDeck.length} کارت نمایش داده می‌شود.</Text>
   </View> : <>
    <View style={[styles.panel,{backgroundColor:theme.panel}]}>
     <Text style={[styles.sectionTitle,{color:theme.text}]}>انتخاب چیدمان</Text>
     <View style={styles.modeRow}><Pressable onPress={()=>setMode("single")} style={[styles.modeButton,{borderColor:theme.accent,backgroundColor:mode==="single"?theme.accent:"transparent"}]}><Text style={{color:mode==="single"?theme.bg:theme.text,fontWeight:"700"}}>تک‌کارت</Text><Text style={{color:mode==="single"?theme.bg:theme.text,fontSize:11,marginTop:4}}>یک پیام نمادین</Text></Pressable><Pressable onPress={()=>setMode("three")} style={[styles.modeButton,{borderColor:theme.accent,backgroundColor:mode==="three"?theme.accent:"transparent"}]}><Text style={{color:mode==="three"?theme.bg:theme.text,fontWeight:"700"}}>سه‌کارت</Text><Text style={{color:mode==="three"?theme.bg:theme.text,fontSize:11,marginTop:4}}>گذشته، اکنون، مسیر پیش‌رو</Text></Pressable></View>
     <Text style={[styles.pickPrompt,{color:theme.text}]}>پیش از انتخاب، لحظه‌ای مکث کن و در دل خود نیتت را مشخص کن. لازم نیست آن را جایی بنویسی؛ فقط موضوعی را که می‌خواهی درباره‌اش تأمل کنی در ذهن نگه دار.</Text>
     <Text style={[styles.smallNote,{color:theme.accent,marginTop:8,marginBottom:10}]}>{selectionActive?(mode==="single"?"یک کارت را لمس کن.":"سه کارت را به‌ترتیب انتخاب کن."):"تمام ۷۸ کارت پشت‌ورو هستند؛ برای بُر زدن و آماده‌سازی دسته، دکمه زیر را بزن."}</Text>
     <View style={styles.cardBackGrid}>{deckOrder.map((cardIndex,slot)=>{const picked=pickedIndices.includes(slot);const spin=shuffleAnim.interpolate({inputRange:[-1,0,1],outputRange:["-9deg","0deg","9deg"]});return <Pressable key={cardIndex} disabled={!selectionActive||picked} onPress={()=>pickCard(slot)} style={styles.cardBackPress}><Animated.View style={[styles.cardBack,{borderColor:theme.accent,backgroundColor:theme.bg,opacity:picked?0.48:1,transform:[{rotate:spin},{translateY:selectionActive&&!picked?-3:0}]}]}><View style={[styles.cardBackInner,{borderColor:theme.accent}]}><Text style={{fontSize:24,color:theme.accent}}>✧</Text><Text style={{fontSize:18,color:theme.accent,marginTop:5}}>✦</Text><Text style={{fontSize:9,color:theme.text,marginTop:7,letterSpacing:1}}>TAROT</Text></View>{picked&&<Text style={[styles.pickedTag,{color:theme.accent}]}>انتخاب شد</Text>}</Animated.View></Pressable>;})}</View>
     {selectionActive&&<Text style={[styles.smallNote,{color:theme.text,textAlign:"center",marginTop:8}]}>انتخاب‌شده: {pickedIndices.length} از {mode==="single"?1:3}</Text>}
     <Pressable onPress={startShuffle} style={[styles.action,{backgroundColor:theme.accent}]}><Text style={styles.actionText}>✦  {selectionActive?"بُر زدن دوباره کارت‌ها":"بُر زدن و آماده‌سازی کارت‌ها"}</Text></Pressable>
     <Pressable onPress={()=>{setShowHistory(true);setReading(null);}} style={[styles.secondaryAction,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>مشاهده تاریخچه فال‌ها ({history.length})</Text></Pressable>
     <Pressable onPress={()=>{setShowDeck(true);setShowHistory(false);setShowSources(false);setReading(null);setSelectedCard(null);}} style={[styles.secondaryAction,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>مشاهده دانشنامه ۷۸ کارت</Text></Pressable>
     <Pressable onPress={()=>{setShowSources(true);setShowHistory(false);setShowDeck(false);setReading(null);}} style={[styles.secondaryAction,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>منابع و روش تفسیر کارت‌ها</Text></Pressable>
    </View>
    {reading&&<View style={styles.readingWrap}><Text style={[styles.sectionTitle,{color:theme.text}]}>چیدمان انتخاب‌شده</Text><Text style={[styles.smallNote,{color:theme.text,marginBottom:12}]}>{reading.date} · {reading.cards.length===1?"فال تک‌کارت":"چیدمان سه‌کارت"}</Text>
     {reading.cards.map((card,index)=><View key={card.id+index} style={[styles.resultCard,{backgroundColor:theme.panel,borderColor:theme.accent}]}>
      <View style={[styles.cardFace,{borderColor:artStyle.accent,backgroundColor:artStyle.surface}]}>
       <TarotArtwork card={card} style={artStyle}/><Text style={[styles.cardSymbol,{color:artStyle.accent,marginTop:-92,marginBottom:46}]}>{card.symbol}</Text><Text style={[styles.cardName,{color:artStyle.ink}]}>{card.name}</Text><Text style={[styles.cardEnglish,{color:artStyle.ink}]}>{card.en}</Text>
      </View>
      <Text style={[styles.position,{color:theme.accent}]}>{card.position} · {card.isReversed?"معکوس":"مستقیم"}</Text>
      <Text style={[styles.meaning,{color:theme.text}]}>{card.isReversed?card.reversed:card.upright}</Text>
      <Pressable onPress={()=>speakMeaning(card)} style={[styles.listen,{borderColor:theme.accent}]}><Text style={{color:theme.accent}}>▶ شنیدن تفسیر</Text></Pressable>
     </View>)}
     <Text style={[styles.disclaimer,{color:theme.text}]}>یادآوری: تاروت ابزاری نمادین و تفسیری برای سرگرمی و خوداندیشی است؛ نتیجه آن قطعیت ندارد و جایگزین قضاوت شخصی یا مشورت تخصصی نیست.</Text>
    </View>}
   </>}
   <View style={styles.footer}><Text style={[styles.footerText,{color:theme.text}]}>طراحی و ایده: Mehdi Fatahi</Text><Text style={[styles.footerText,{color:theme.text}]}>نسخه آغازین تاروت · استفاده آفلاین</Text></View>
  </ScrollView>
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 safe:{flex:1},container:{padding:18,paddingBottom:36},center:{flex:1,alignItems:"center",justifyContent:"center"},top:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:18},kicker:{fontSize:10,letterSpacing:3,fontWeight:"800"},title:{fontSize:30,fontWeight:"900",marginTop:5},subtitle:{fontSize:12,marginTop:5,opacity:.8},iconButton:{width:44,height:44,borderWidth:1,borderRadius:14,alignItems:"center",justifyContent:"center"},hero:{borderWidth:1,borderRadius:22,padding:20,alignItems:"center",marginBottom:16},heroSymbol:{fontSize:40},heroTitle:{fontSize:22,fontWeight:"800",marginTop:4},heroText:{fontSize:13,lineHeight:23,textAlign:"center",marginTop:9,opacity:.9},stats:{flexDirection:"row",justifyContent:"space-around",width:"100%",marginTop:20},statNum:{fontSize:23,fontWeight:"900",textAlign:"center"},statLabel:{fontSize:11,marginTop:3},panel:{borderRadius:20,padding:17,marginBottom:16},sectionTitle:{fontSize:19,fontWeight:"800",marginBottom:13},modeRow:{flexDirection:"row",gap:10},modeButton:{flex:1,borderWidth:1,borderRadius:14,padding:13,alignItems:"center"},action:{borderRadius:14,padding:15,alignItems:"center",marginTop:17},actionText:{color:"#172019",fontWeight:"900",fontSize:15},secondaryAction:{borderWidth:1,borderRadius:13,padding:12,alignItems:"center",marginTop:10},readingWrap:{marginTop:8},resultCard:{borderWidth:1,borderRadius:20,padding:15,marginBottom:13},pickPrompt:{fontSize:13,lineHeight:24,textAlign:"center",marginTop:15},cardBackGrid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"center",gap:8,marginTop:12},cardBackPress:{width:"22%",minWidth:68,maxWidth:84,aspectRatio:0.62},cardBack:{flex:1,borderWidth:1.5,borderRadius:11,padding:5,shadowColor:"#000",shadowOpacity:0.28,shadowRadius:5,shadowOffset:{width:0,height:3},elevation:4},cardBackInner:{flex:1,borderWidth:1,borderRadius:7,alignItems:"center",justifyContent:"center"},pickedTag:{fontSize:8,textAlign:"center",fontWeight:"800",marginTop:2},cardFace:{borderWidth:1,borderRadius:14,minHeight:218,alignItems:"center",justifyContent:"center",padding:10,backgroundColor:"rgba(0,0,0,0.12)",overflow:"hidden"},cardOrnament:{fontSize:22},cardSymbol:{fontSize:38,marginVertical:6},cardName:{fontSize:19,fontWeight:"900",textAlign:"center"},cardEnglish:{fontSize:11,opacity:.75,marginTop:5},position:{fontSize:13,fontWeight:"800",marginTop:13},meaning:{fontSize:14,lineHeight:25,marginTop:7},listen:{alignSelf:"flex-start",borderWidth:1,borderRadius:12,paddingVertical:8,paddingHorizontal:13,marginTop:12},disclaimer:{fontSize:11,lineHeight:20,opacity:.75,marginTop:5},footer:{alignItems:"center",marginTop:15,gap:5},footerText:{fontSize:11,opacity:.65},label:{fontSize:13,fontWeight:"700"},themeRow:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:10},themeChip:{paddingVertical:9,paddingHorizontal:12,borderRadius:20,borderWidth:2},switchRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:18},smallNote:{fontSize:12,lineHeight:21,opacity:.8},rowBetween:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},historyItem:{borderBottomWidth:1,paddingVertical:12},searchInput:{borderWidth:1,borderRadius:12,padding:12,marginBottom:10,textAlign:"right"},filterButton:{flex:1,borderWidth:1,borderRadius:12,padding:10,alignItems:"center"},deckItem:{flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,paddingVertical:12},selectedCard:{borderWidth:1,borderRadius:15,padding:14,marginTop:12}
});
