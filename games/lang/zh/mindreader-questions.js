// Simplified Chinese. English question | question | four options, in the order of the pool.
const lines = `{P}'s idea of a great night out|{P}心目中最完美的夜生活|找家好馆子吃一顿|看演出或听现场|和朋友玩一晚上游戏|放鸽子，在家躺着
{P}'s go-to karaoke style|{P}去K歌，一般走什么路线|飙高音的苦情歌|经典摇滚|突然来段说唱，全场震惊|打死也不唱
The movie type {P} would choose tonight|今晚看电影，{P}会选哪种|喜剧片|动作片|吓人的|能大哭一场的
What {P} would do with a free day alone|{P}一个人放一天假，会干什么|睡觉|打扫收拾屋子|捣鼓自己的小项目|一口气追完一整部剧
{P}'s reaction to a surprise party|朋友给{P}办惊喜派对，{P}的反应是|开心到飞起|感动到哭|其实早就知道了|默默计划报复
How {P} would spend a snow day|下大雪出不了门，{P}会怎么过|堆雪人|窝在被子里|烤点好吃的|照样干活
{P}'s ideal seat at the movies|{P}看电影最爱坐哪儿|正中间|最后一排|靠过道|自家沙发上
On a game show, {P} would|{P}要是上了电视答题节目，会|一路赢到底|栽在最简单的题上|跟主持人吵起来|圈粉无数
{P}'s favorite kind of game|{P}最爱玩哪种游戏|知识问答|打牌或桌游|电子游戏|能耍赖的都行
What {P} would do if the power went out all night|停电一整晚，{P}会干什么|点上蜡烛讲故事|早早睡觉|去看看邻居怎么样|趁冰淇淋没化全吃光
{P}'s weekend morning|{P}的周末早晨是这样的|早早起来活动|慢悠悠吃早餐|一觉睡到中午|睁眼就看屏幕
What {P} does at a wedding|{P}参加婚礼时，通常在|第一个冲进舞池|守着吃的|感动得直掉眼泪|盘算怎么提前溜
{P}'s favorite way to exercise|{P}最喜欢的运动方式|出门散步|去健身房|在家里到处蹦跶跳舞|所有购物袋一趟拎上楼
{P}'s idea of a perfect rainy afternoon|下雨的午后，{P}觉得怎么过最完美|拼图铺满一地|裹着毯子连看好几部电影|做烘焙，弄得到处是面粉|一觉睡过去
{P} at a sleepover|去朋友家过夜，{P}是哪种人|熬到最晚的|第一个睡着的|鬼故事讲得最吓人的|把零食全包了的
{P}'s go-to plan for game night|游戏之夜，{P}最爱安排什么|你比我猜，手舞足蹈那种|安安静静拼拼图|那必须是捉迷藏|轮流讲笑话，看谁先绷不住
{P} on a bike ride|{P}骑自行车出去玩|跟所有人比谁先到坡顶|见到松鼠就要停下来看|慢悠悠地开心转圈|刚骑一英里就要吃零食
{P}'s pick for a playground game|在操场上玩，{P}会选什么|抓人游戏|四方格拍球|比赛吊单杠|坐长椅上点评所有人
{P}'s sidewalk chalk creation|给{P}几根粉笔在地上画，会画出|一道大彩虹|一排跳房子格子|一张神秘藏宝图|一大团快乐的涂鸦
At the library, {P} heads straight for|一进图书馆，{P}就直奔|漫画区|绘本区|鱼缸|懒人沙发
{P}'s favorite thing to do at the park|{P}去公园最爱干什么|荡秋千，越高越好|喂鸭子|哪儿最高就爬哪儿|在树下看书
{P} at a magic show|看魔术表演时，{P}会|大声喊出魔术怎么变的|死盯着找破绽|什么环节都抢着上台|鼓掌鼓得最响
{P}'s favorite afternoon activity|{P}下午最喜欢干什么|打游戏|画画或涂色|用积木搭高塔|在街上来回骑车
{P} at the roller rink|{P}去轮滑场|全程扶墙|倒着滑，跟高手一样|又转又跳，疯狂炫技|坐在场边吃薯条
{P} at the arcade|{P}在电玩城|攒着换最大的奖品|把钱全砸在一台机器上|专门看别人玩|见到奖票就收
{P}'s favorite kind of picnic|{P}最喜欢哪种野餐|铺张毯子吃三明治|精致大餐，还配布餐巾|抱着薯片袋直接吃|蚂蚁剩什么就吃什么
{P} at the pool|{P}在泳池里一般|在巨型火烈鸟上漂一天|在水下倒立|认认真真游圈|在浅水区看书
{P}'s dance move at a family party|家庭聚会上，{P}会跳什么舞|机械舞|毛毛虫|一脸严肃地转圈|站着不动，跟着点头
{P}'s favorite hiding spot in hide and seek|玩捉迷藏，{P}最爱躲哪儿|洗衣筐里|窗帘后面|床底下|狗每次都能找到的地方
{P}'s job on a treasure hunt|去寻宝，{P}负责什么|看地图|挖|背零食|宝藏还没找到就先花上了
{P} in a pillow fort is|用枕头搭了个城堡，{P}是里面的|总设计师|门口的守卫|睡着的那个|非要对暗号的那个
How {P} does a jigsaw puzzle|{P}是怎么拼拼图的|必须先拼边|按颜色分类|随手抓一块就试|偷藏一块，留着最后自己拼
{P} when losing a board game|桌游快输了，{P}会|照样玩得开心|变得非常非常安静|要求再来一局|把规则大声重念一遍
The circus act {P} would try|进了马戏团，{P}想试试哪个|走钢丝|抛接球|小丑|卖爆米花的
{P} in the school play would be|学校演话剧，{P}会是|主角|在后台掌控全局的|一棵非常敬业的树|冲台下挥手的那个
How {P} reads a mystery|{P}看推理小说的时候|早早就猜到结局|看谁都像凶手|每次都大吃一惊|偷翻最后一页
{P}'s sandcastle would be|{P}堆的沙堡会是什么样|超大，还带护城河|小而精致|堆着堆着成了美人鱼|被{P}自己踩扁了
The first thing {P} does at the playground|到了游乐场，{P}第一个冲向|秋千|最高的滑梯|攀爬架|位置最好的长椅
{P}'s kite, on a windy day|大风天，{P}的风筝会|飞得老高|挂在树上|跟别人的风筝缠在一起|反过来把{P}放上天
How {P} watches a scary part of a movie|电影演到吓人的地方，{P}会|瞪大眼睛看|从指缝里看|躲在抱枕后面|突然想去拿零食
{P} and a big box of art supplies|给{P}一大箱画画工具，结果是|画出一幅好看的画|亮片撒得到处都是|画来画去还是老一套|把彩笔按颜色排整齐
The carnival game {P} can't walk past|{P}一看到就走不动道的游乐摊位是|套圈|飞镖扎气球|抡大锤测力气|猜罐子里有几颗糖
When a board game starts, {P} is the one who|桌游一开始，{P}就是那个|大声念完所有规则的人|抢自己最爱那颗棋子的人|自己加规则的人|问有没有零食的人
Halfway through a boring movie, {P} will|电影又闷又长，看到一半，{P}会|硬撑到最后|悄悄睡着|开始吐槽|提议马上换片
One puzzle piece is missing at the very end. {P}|拼图拼到最后，发现少了一块。{P}会|钻到桌子底下找|怪厂家漏装|承认是自己藏的|就当拼完了
The game {P} would most likely win at|{P}最有可能赢哪个游戏|你比我猜|国际象棋或跳棋|迷你高尔夫|捉迷藏
When the movie credits roll, {P}|电影一放片尾字幕，{P}就|坐等彩蛋|立刻起身走人|想讨论结局|刚刚睡醒
{P}'s charades style|玩你比我猜，{P}是什么风格|浮夸派演技|动作又小又看不懂|笑到演不下去|一不小心说出答案
The app {P} opens when there's a spare minute|{P}一有空就会点开什么|游戏|相册|短视频|天气，又看一遍
Given an empty Saturday and a cardboard box, {P} would|周六没事干，只有一个大纸箱，{P}会|搭个城堡|做艘宇宙飞船|叠整齐拿去回收|送给猫
{P}'s bowling technique|{P}打保龄球的样子|又稳又认真|双手从胯下往前推|全速冲进边沟|哪怕倒一个瓶都要跳舞庆祝
In a video game, {P} spends the most time|玩电子游戏，{P}把时间都花在|闯关|捏脸换装|到处瞎逛|问哪个键是跳
Family movie night: {P}'s most important job|全家一起看电影，{P}最重要的任务是|选片|做爆米花|抢最舒服的毯子|讲解全部剧情
When {P} hears their favorite song in a store|逛店时听到自己最爱的歌，{P}会|大声跟着唱|偷偷扭两下|听完再走|假装没听过
{P} gets the videoke songbook. Then|K歌时点歌本到了{P}手里，接下来|歌号都背下来了，直接输|翻了半小时还没选好|一口气点十首|替害羞的朋友点一首
The street game {P} would win|玩菲律宾的街头游戏，{P}最可能赢哪个|画线拦人，谁也别想过去|扔拖鞋打罐子，百发百中|跳人背，毫不畏惧|跳皮筋，举到头顶都能过
In a teleserye, {P} would be|{P}要是演狗血家庭剧，会是|失散多年的双胞胎|藏着大秘密的豪门奶奶|专门负责搞笑的闺蜜或兄弟|一醒来就失忆的那个
The music is on, but the dance floor is empty. {P}|音乐响了，舞池里却没人。{P}会|第一个上，一个人也不怕|硬拉三个人一起|就等一个勇士先上|坐在椅子上跳
{P}'s perfect vacation|{P}的完美假期是|躺在沙滩上|逛大城市|住山里的小木屋|自驾，走到哪儿算哪儿
On a long flight, {P} would be|坐长途飞机，{P}会|还没起飞就睡着了|一直看电影|看书|紧张地盯着机翼
{P}'s style of packing for a trip|{P}收拾行李的风格|提前几周，还列清单|出发前一晚|出门前一小时|什么都带，带太多
{P} at a theme park is|到了主题乐园，{P}会|坐最猛的过山车|见什么吃什么|帮大家看包|到处找阴凉
When lost, {P} will|迷路了，{P}会|看地图|找人问|坚持说就是这条路|当成一场冒险
{P}'s role in planning a group trip|朋友组团旅行，{P}是什么角色|做表格的总指挥|只有一个要求，但很坚决|什么都说好|出发前一天才知道
{P}'s first move in a new city|到了一座新城市，{P}第一件事是|找吃的|打卡著名景点|随便走走|回酒店睡一觉
{P}'s favorite way to travel|{P}最喜欢怎么旅行|坐飞机|开车|坐火车|坐沙发
The souvenir {P} always brings home|{P}每次旅行必带回来的是|冰箱贴或马克杯|T恤|零食|只有照片
The place {P} would visit tomorrow for free|明天免费出发，{P}会去哪儿|欧洲|亚洲|热带海岛|又冷又荒凉的地方
{P} on a hike is|跟大家去爬山，{P}总是|远远走在最前面|看到什么都要拍|一直问还有多远|在车里等大家
{P}'s airport style|{P}赶飞机的风格|提前三小时到|时间掐得刚刚好|一路狂奔去登机口|直接住在美食区
{P}'s favorite road trip snack|自驾路上，{P}最爱吃什么|牛肉干|混合坚果|加油站买的糖|一大包薯片，大家分
{P}'s first night in a hotel room|住酒店的第一晚，{P}会|把房间里的按钮全按一遍|马上把行李全拿出来放好|在大床上斜着睡|打电话回家说这儿真不错
{P}'s favorite seat on an airplane|坐飞机，{P}最爱哪个位置|永远靠窗|靠过道，方便伸腿|零食车停哪儿就坐哪儿|哪儿都行，安静就好
The city {P} most wants to visit|{P}最想去哪座城市|巴黎|东京|纽约|悉尼
{P} at the beach|{P}到了海边会|挖一个超级大坑|在阴凉处看一天书|游得比谁都远|堆出全场最棒的沙堡
The first stop for {P} at the zoo|去动物园，{P}第一站是|企鹅馆|猴山|爬行动物馆|纪念品店
On a long train ride, {P}|坐长途火车，{P}会|一路看风景|靠着窗户打盹|跟陌生人聊天|数过了几座桥
{P}'s camping setup|{P}去露营，住得怎么样|十分钟搭好帐篷|帐篷搭反了|两棵树中间挂个吊床|最后还是睡车里
On a boat ride, {P}|{P}坐船的时候|站在船头张开双臂|一直问什么时候靠岸|待在船舱里看电影|见到别的船就挥手
{P}'s favorite view on a trip|旅行时，{P}最爱看什么风景|高山|海浪|城市夜景|开满野花的原野
During a road trip sing-along, {P}|自驾路上大合唱，{P}会|带头开唱|每首歌的词都会|先哼着，等副歌再唱|坚持要听电台
{P} at a restaurant in a foreign country|{P}在国外的餐厅点菜|指着菜单上的图点|点最神秘的那道|问有没有英文菜单|出发前先学三个词
What {P} would want stranded on a desert island|{P}流落荒岛，最想带什么|一本好书|一张吊床|够吃一年的零食|一把超级大伞
{P} on a snowy mountain trip|去雪山玩，{P}会|在初级道上滑出气势|搭个雪堡|坐在火炉边喝热可可|一直摔，摔一次笑一次
{P}'s wake-up time on vacation|{P}度假时几点起床|日出就起，随时出发|八点，再赖一会儿床|中午，毫不后悔|早餐自助一开门就起
On a pirate ship, {P} would be|上了海盗船，{P}会是|船长|瞭望员|厨子|那只鹦鹉
{P}'s seat in the car|坐车时，{P}会坐哪儿|副驾驶，拿着地图|靠窗|最后一排|零食在哪儿就坐哪儿
Stuck on a desert island, {P} would first|被困荒岛，{P}第一件事是|搭个窝棚|找吃的|在沙滩上写“救命”|跟椰子交朋友
The wild place {P} would explore|{P}想去哪儿探险|丛林深处|海底|雪山顶上|酒店泳池
{P} on a trip to space would miss|上了太空，{P}会想念什么|新鲜空气|正经饭菜|自己的床|跟大家炫耀这件事
The strangest ride {P} would say yes to|这些奇葩交通工具，{P}最愿意坐哪个|热气球|骆驼|潜水艇|冲下坡的购物车
On a camping trip, {P} is in charge of|去露营，{P}负责什么|搭帐篷|生火|讲鬼故事|抱怨虫子太多
{P} in a giant museum|逛超大的博物馆，{P}会|每块说明牌都看完|直奔恐龙|先找到纪念品店|坐下来帮大家看外套
The room {P} would pick in a real castle|在真正的城堡里，{P}会挑哪间房|塔楼最顶层|藏书室|厨房|秘密通道
{P}'s postcard home would say|{P}寄回家的明信片上会写|要是你也在就好了|一个超长的故事|只画了幅画|{P}人都到家了，它还没到
{P} coming home from a trip|旅行回来，{P}会|马上收拾行李|行李箱在那儿放一周|直奔自己的床|已经在计划下一次了
The wild animal {P} would most want to see up close|{P}最想近距离看哪种野生动物|大象|鲸鱼|企鹅|都不想，看照片就够近了
The hotel has a pool with a waterslide. {P} is|酒店泳池有水滑梯！{P}已经|换好泳衣了|先去试水温了|在躺椅上躺下了|迷路了，还在找电梯
The thing {P} is most likely to forget on a trip|{P}旅行最容易忘带什么|牙刷|充电器|睡衣|什么都不忘，有清单
A giant ball of yarn is 20 miles off the road. {P} says|离公路20英里有个巨型毛线球，{P}说|必须去看|有冰淇淋才去|继续开|呼噜呼噜……
On vacation, {P} takes pictures mostly of|度假时，{P}拍的照片大多是|风景|人|吃的|自己的大拇指
Stuck in an airport for three hours, {P} will|在机场要等三个小时，{P}会|把每家店逛一遍|找个舒服的地方看书|玩手机游戏|跟陌生人交朋友
{P}'s dream vehicle for a long journey|{P}长途旅行的梦想座驾|房车|帆船|热气球|带滑梯的私人飞机
When the plane hits a bumpy patch, {P}|飞机遇到颠簸，{P}会|特别淡定|死死抓住扶手|喊“哇呼——”|担心饮料洒了
The night before a big trip, {P} is|大旅行前一晚，{P}在|激动得睡不着|再查一遍清单|刚开始收拾行李|安详地打呼噜
{P}'s favorite part of camping|露营时，{P}最喜欢哪个环节|篝火|看星星|睡帐篷|开车回家睡真正的床
The tour guide asks for questions. {P}|导游问大家有没有问题。{P}|大概有十二个|问午饭在哪儿吃|礼貌地不说话|十分钟前就走丢了
On a cruise, you'd find {P}|坐邮轮，去哪儿能找到{P}|泳池边|自助餐厅|在甲板上找海豚|迷路了，正在找自己的舱房
{P} wins a free trip but must pick right now|{P}中了免费旅行，但必须马上选一个|有棕榈树的地方|城堡之旅|超大水上乐园|哪儿好吃去哪儿
{P}'s favorite seat in a jeepney|坐菲律宾的吉普尼小巴，{P}最爱坐哪儿|最前面，司机旁边|司机正后方，帮大家传车费|门口，吹风凉快|哪儿能打盹就坐哪儿
Everyone is waiting for {P}'s pasalubong. It's|大家都在等{P}旅行带回来的礼物，结果是|每家一盒点心|钥匙扣，亲戚孩子人手一个|芒果干，已经吃掉一半了|“我啊！我就是礼物！”
{P} packs a balikbayan box. It's mostly|{P}给老家寄一大箱东西，里面大多是|巧克力，一层又一层|香皂、洗发水和润肤乳|肉罐头，够吃一年|鞋子，里面还塞满礼物
{P} needs to get off the jeepney|坐小巴要下车了，{P}会|中气十足地喊“师傅，停一下！”|小声说一句，谁也没听见|熟练地敲敲车顶|不好意思喊，坐到下个路口
The trip starts at 5 a.m. At 4:55, {P} is|早上5点出发，4点55分，{P}在|车里，安全带都系好了|还在洗澡|找另一只鞋|给大家做三明治
If {P} won a million dollars, the first thing to happen would be|{P}中了一百万美元，第一件事是|把账还清|订一场豪华旅行|买房|谁也不告诉
{P}'s dream superpower|{P}最想要哪种超能力|飞|隐身|读心术|让时间停下来
In a zombie apocalypse, {P} would be|丧尸来了，{P}会是|带头的|零食全在身上的那个|第一个被咬的|一直躲到结束的
What {P} would save from a fire first (everyone's safe!)|家里着火（人都没事！），{P}先抢救什么|手机|照片|最爱的衣服|某样完全没用的东西
The animal {P} would most like to be|{P}最想变成哪种动物|家猫|老鹰|海豚|熊，因为可以冬眠
The job {P} would secretly love|{P}偷偷觉得哪份工作最棒|厨师|侦探|摇滚明星|公园护林员
The time machine is ready. {P} is going|时光机准备好了，{P}要去|遥远的过去|遥远的未来|回到小时候|哪儿也不去，听着就危险
The thing {P} would be most likely to win an award for|{P}最有可能拿到哪个奖|最佳厨艺奖|最会讲故事奖|最佳午睡奖|最佳军师奖
In a heist movie, {P} would be|在盗窃大片里，{P}会是|幕后主脑|负责开车跑路的|黑客|触发警报的那个
The thing {P} would rather do than public speaking|{P}宁愿干什么，也不想当众演讲|抓一条蛇|跳伞|帮所有人报税|没有，{P}就爱拿话筒
If {P} were a kitchen appliance|{P}要是一件厨房电器，会是|咖啡机|搅拌机|慢炖锅|烟雾报警器
{P} sees a big red button marked DO NOT PRESS|{P}看到一个大红按钮，写着“千万别按”|已经按了|转身走开|怂恿别人去按|先看说明书
The skill {P} would instantly learn|{P}想一秒学会哪项技能|一门新语言|一种乐器|大厨级厨艺|什么都会修
If {P} woke up as a giant|{P}一觉醒来变成了巨人，会|在镇上到处咚咚走|把房子掀起来看看里面|在大院子里睡一觉|要一份大得多的早餐
If {P} could be invisible for one day|{P}能隐身一天，会|从冰箱里偷点零食|去学校吓大家一跳|坐最好的位置看电影|总算能清静清静
If the school bus could fly, {P} would|校车要是会飞，{P}会|抢靠窗的位置|问能不能让自己开|起飞前先要点零食|带个降落伞，以防万一
If {P} found a magic lamp|{P}捡到一盏神灯，会|许愿要吃不完的煎饼|要一条宠物龙|先许愿世界和平|许愿再多几个愿望
If {P} could shrink to the size of an ant|{P}要是缩成蚂蚁那么大，会|去桌子底下探索面包渣|骑着甲虫到处跑|盖一座迷你小屋|用迷你嗓门喊救命
If the house started floating away, {P}|房子突然飘上天了，{P}会|先抢救全家福|先抢救零食|用绳子把整栋房子拴住|开心地跟邻居挥手
If {P} found a unicorn in the backyard|{P}在后院发现一只独角兽，会|马上问能不能骑|喂它一根胡萝卜|拍张照给家人看|假装这很正常
If the moon were made of cheese, {P} would|月亮要是奶酪做的，{P}会|咬上一大口|问有没有饼干配|办一场奶酪品尝会|问是不是切达奶酪
If {P} could relive one day of summer|能把夏天里的一天重过一遍，{P}会|在床上躺一整天|去来一场大冒险|把家里的零食全吃光|让这一天永远不结束
If {P} could bring one thing into a movie theater|{P}能带一样东西进电影院，会带|一大桶爆米花|自己的小毯子|一只能趴腿上的猫|看片尾字幕用的小手电
{P} finds a dragon egg. Then|{P}捡到一颗龙蛋，然后|孵出来，还给它起名|打电话给科学家|藏在浴缸里|做个超大煎蛋卷
If {P} ruled a tiny country, the first law would be|{P}要是当了小国国王，第一条法律是|全民午睡|先吃甜点再吃饭|人人都要善良|设立“{P}节”
In a fairy tale, {P} would be|在童话故事里，{P}会是|英雄|智慧的老巫师|会说话的动物|只想睡觉的巨魔
If {P} had a robot, it would mostly|{P}有个机器人，主要让它|打扫卫生|做饭|陪{P}玩游戏|找{P}弄丢的东西
If {P} could swap places with someone for a day|{P}能跟人交换身份一天，会选|电影明星|宇航员|国王或女王|家里的宠物
{P} as a superhero would be known for|{P}当了超级英雄，会因为什么出名|超级善良|力大无穷|披风特别帅|总是晚到一点点
If {P} had a hidden room, it would be|{P}家里有间密室，里面是|图书室|游戏房|室内泳池|零食，从地板堆到天花板
{P} can walk through walls. First stop|{P}学会了穿墙，第一站是|糖果店|晚上的博物馆|银行金库，就看看|卡在墙中间
{P} finds a message in a bottle. {P}|{P}捡到一个漂流瓶，里面有封信。{P}会|写封回信|按信上说的去冒险|裱起来|把错别字改了
If a statue of {P} stood in the park, it would be|公园里给{P}立了座雕像，会是|指着远方|在大笑|手里拿着零食|身上站满快乐的鸽子
{P} can talk to one animal. They'd choose|{P}能跟一种动物说话，会选|狗|海豚|一肚子八卦的乌鸦|蜘蛛，得先立个规矩
If {P} got sucked into a video game, they would|{P}被吸进电子游戏里了，会|到处找宝藏|跟大反派交朋友|找出口|一上来就丢三条命
If {P} had a theme song, it would be|{P}要是有主题曲，会是|欢快带劲的|英雄大片配乐|慢悠悠很放松的|搞笑的马戏团音乐
Offered a free trip to the moon, {P} says|有人请{P}免费去月球，{P}说|出发！|家人一起去我才去|那儿有厕所吗？|谢了，地上挺好
If {P} had a pause button for the world, they would|{P}能按暂停键让世界停住，会|睡一觉|把手头的事做完|好好享受美好瞬间|搞点无伤大雅的恶作剧
{P} finds a treasure map in the attic. They will|{P}在阁楼找到一张藏宝图，会|今天就开挖|认真筹备一次探险|裱起来挂墙上|画张假的骗朋友
In a world with no screens, {P} would|世界上要是没有屏幕了，{P}会|看一大堆书|整天在外面玩|发明新游戏|满怀希望地盯着墙
If {P} opened a shop, it would sell|{P}要是开店，会卖|糖果|书|花花草草|特别讲究的袜子
{P} gets to be in any movie. They choose to be|{P}可以进任何一部电影，会选当|主角|搞笑担当的朋友|披风很酷的反派|吃爆米花的群演
If {P} were a fantaserye hero, the power would come from|{P}要是奇幻剧主角，超能力从哪儿来|吞了一颗魔法石|一双会发光的拖鞋|奶奶的秘制红烧肉|大声喊自己的名字
If {P} ran a sari-sari store|{P}要是开了家小卖部|门口贴着“今日不赊账”|零食有一半进了{P}的肚子|每个小孩都送一颗糖|会变成整条街的八卦中心
If {P}'s slippers could talk, they'd say|{P}的拖鞋要是会说话，会说|“我的另一半呢？”|“我们从来没去过高级地方。”|“求求你，洗洗我们吧。”|“全城最棒的脚！”
{P}'s biggest pet peeve|{P}最受不了什么|吃东西吧唧嘴|别人迟到|前面的车开太慢|水槽里堆着脏碗
The chore {P} hates most|{P}最讨厌哪样家务|洗碗|洗衣服|刷厕所|倒垃圾
How {P} handles a spider in the house|家里有蜘蛛，{P}会|一巴掌拍死|把它送到外面去|喊人来帮忙|搬家
{P}'s phone battery is usually|{P}的手机电量一般是|满格|一半左右|不到20%|已经关机
{P}'s most likely reason for running late|{P}迟到最可能是因为|钥匙找不到了|忘了时间|据说是堵车|{P}从不迟到
{P}'s worst habit|{P}最大的坏毛病是|拖延|爱插嘴|手机玩太久|东西乱放
{P}'s most used emoji is probably|{P}最常用的表情大概是|笑哭|爱心|点赞|{P}不用表情
{P}'s bedtime on a free Friday|周五晚上没事，{P}几点睡|10点前|11点左右|半夜12点上下|睡觉？什么睡觉？
The hardest thing for {P} to give up for a month|让{P}戒一个月，哪样最难|咖啡或茶|糖|社交软件|电视和电影
{P}'s secret weapon in an argument|{P}吵架的秘密武器|摆事实|嗓门大|不说话|把大家逗笑
{P}'s shopping style|{P}的购物风格|五分钟搞定走人|一逛几个小时|只在网上买|去买牛奶，抱回一顶帐篷
{P}'s approach to a new gadget|{P}拿到新的数码产品，会|先看说明书|每个键都按一遍|找个年轻人问问|看教学视频
{P}'s first thought in the morning|{P}早上醒来第一个念头|咖啡|再睡五分钟|今天星期几？|冲！
{P}'s most-used phrase|{P}最常说的一句话是|到了没有啊？|差不多就行了|我待会儿再弄|谁说的？
{P}'s way of making the bed|{P}是怎么铺床的|平平整整，四角掖好|随便一拉，皱巴巴还挺得意|不铺，床而已嘛|祈祷没人来看
{P} at the grocery store|{P}逛超市时|每个标签都要看|推着购物车飞奔|购物清单转眼就丢|晃着晃着去了麦片区
{P}'s sleeping position|{P}的睡姿是|四仰八叉，像只海星|蜷成一团，像只虾|脚伸到床外面|坐着睡，像只狐獴
{P} and coats|天冷了，{P}和外套的关系是|出门前就拉好拉链|上了车才想起来冷|穿是穿了，从来不拉|让别人帮忙拉拉链
{P} and the morning alarm|早上闹钟响了，{P}会|响一声就起|至少按掉三次|迷迷糊糊关了，自己都不知道|完全没听见，接着睡
When {P} is nervous, {P} usually|{P}一紧张，{P}就会|哼歌|掰手指|说话特别快|讲没人想听的笑话
{P} and socks|说到袜子，{P}是|永远成双成对|故意穿不一样的|谁需要袜子？|洗进去十只，出来一只
{P} stuck on hold with the phone company|{P}打客服电话，一直在排队等|跟着音乐哼|开着免提去洗碗|挂了，晚点再打|戏精上身，唉声叹气
{P}'s favorite way to hear good news|有好消息时，{P}会|喊得全家都听见|微微一笑，说声谢谢|给认识的人挨个打电话|让人再说两遍
{P}'s way of eating cereal|{P}吃麦片是什么样|故意嚼得嘎嘣响|泡软了也吃得一口不剩|端起碗喝牛奶|边吃边看包装盒
{P} when someone says it's raining outside|有人说外面下雨了，{P}会|马上去看|问能不能借把伞|说“我就知道”|接着玩，直到雨大得没法装没看见
{P}'s way of saying good morning|{P}怎么跟人说早安|隔着老远使劲挥手|先抱一下再说|哼一声，竖个大拇指|在被窝里点点头
{P}'s bookmark is|{P}看书用什么当书签|正经书签|折个角|手边有什么用什么|全靠记，通常记错
How {P} tells a story|{P}讲故事的时候|直奔主题|每个角色都配音|中间岔开三个小故事|还没到好笑的地方自己先笑
{P} hunting for the TV remote|电视遥控器不见了，{P}会|几秒就找到|把每个靠垫都掀开|怪别人|原来一直坐在屁股底下
How {P} makes a decision|{P}是怎么做决定的|跟着感觉走|想好几天|问遍所有人|点兵点将，点到谁就是谁
{P}'s laugh|{P}笑起来是什么样|轻轻一笑|咯咯咯停不下来|隔壁都听得见|没声音，光抖
What {P} does with a leftover box or bag|用完的盒子和袋子，{P}会|拿去回收|留着，万一用得上|改造成别的东西|专门有个盒子装盒子
{P} in an elevator|{P}坐电梯的时候|按钮要按两下|跟陌生人聊天|盯着楼层数字|不坐，走楼梯
How {P} gets into a cold swimming pool|泳池水很凉，{P}怎么下水|扑通一声直接跳|一个脚趾一个脚趾地试|得有人倒数|负责给大家拿毛巾
{P} caught in the rain|突然下雨了，{P}会|赶紧跑去躲雨|当然带了伞|专踩水坑|照样慢悠悠地走
What {P} does with a blanket|有条毯子，{P}会怎么用|大方地分给别人|把自己裹成卷饼|一点一点抢过来|当披风披着
{P}'s face when they're trying not to laugh|{P}憋笑时的表情是|一脸正经|嘴巴抿得紧紧的|只能扭头不看|已经笑出来了
When {P} stubs a toe, it's|{P}踢到脚趾头，会|默默忍痛|大喊一声“哎哟”|单脚满屋子跳|说都怪桌子
{P} waiting in a long line|排长队时，{P}会|交个新朋友|发呆|数前面还有几个人|换一队，然后后悔
What {P} says to furniture after bumping into it|{P}撞到家具，会对它说|对不起|疼！|谁放这儿的？|什么都不说，它心里有数
{P}'s desk, room or favorite corner|{P}的书桌、房间或小天地|整整齐齐|很乱，但{P}知道东西在哪儿|到处是小宝贝|科学家可能会在那儿发现新物种
Somebody sends {P} a very long message. {P}|有人给{P}发了超长一段消息。{P}会|回一篇小作文|回个大拇指|直接打电话过去|想着待会儿回，然后忘了
When {P} tells a joke|{P}讲笑话的时候|发挥完美|包袱还没抖自己先笑|忘了结尾|讲完还要解释一遍
When assembling something from a box, {P}|组装买回来的家具，{P}会|先把零件全部摆好|按步骤来|不看说明书|装完多出几颗螺丝
{P} waves back at a stranger by mistake. Then they|{P}以为陌生人在跟自己挥手，挥了回去，然后|一笑而过|假装在理头发|自信地继续挥|尴尬一整个星期
{P}'s photo collection is mostly|{P}手机相册里大多是|家人朋友|宠物|日落和花|手滑拍糊的
When someone else is driving, {P}|别人开车时，{P}会|看风景|热心指点怎么开|掌管音乐|两分钟就睡着
Self-checkout says "unexpected item." {P}|自助收银提示“物品异常”，{P}会|淡定等店员来|跟机器吵架|全拿起来重扫|换一台机器
The video call won't unmute. {P} will|视频通话时麦克风打不开，{P}会|淡定地修好|不管，照样说|使劲挥手|挂了重新打
{P} hums or sings the most while|{P}什么时候最爱哼歌唱歌|洗澡时|做饭时|坐车时|从来不唱，只吹口哨
Asked where to eat, {P} usually says|问{P}去哪儿吃，一般会说|随便，你定|老地方|试试新的吧|有薯条就行
{P} texts "On the way na!" That means|{P}发消息说“在路上了！”，意思是|真的在路上了|刚进浴室洗澡|还在挑衣服|还躺在床上，但有在考虑起床
There's an ice cream tub in the freezer. {P}|冰箱里有个冰淇淋桶，{P}会|知道里面是冻鱼，才不上当|每次都被骗|鱼就是TA放进去的|先晃一晃确认
Asked where something is, {P}|问{P}东西放哪儿了，{P}会|努努嘴指个方向|说“就在那个什么旁边”|起身帮你找出来|说“用眼睛找，别用嘴找”
A mountain of tsinelas at the door after a party. {P}|聚会散场，门口堆了一座拖鞋山。{P}会|一眼找到自己的那双|穿着两只不一样的回家|帮大家一双双摆好|“不小心”穿走更好看的那双
{P} sees a sign that says "Wet paint"|{P}看到牌子上写着“油漆未干”，会|绕得远远的|伸手摸摸看|靠上去才看到牌子|提醒每个路过的人
The snack {P} can't resist|{P}最抵挡不住哪种零食|薯片|巧克力|奶酪|酸的或软糖
If {P} could only eat one cuisine forever|一辈子只能吃一种菜系，{P}会选|意大利菜|墨西哥菜|中餐或泰国菜|地道的美式家常菜
At a buffet, {P} goes straight for|吃自助餐，{P}直奔|主菜|面包|先吃甜点|先转一圈，认真规划
How {P} feels about pineapple on pizza|披萨上放菠萝，{P}觉得|超爱|还行吧|绝对不行|能为这事吵一个小时
A restaurant gets {P}'s order wrong. {P} will|餐厅上错了菜，{P}会|客气地请他们换|就这么吃了|回到家才抱怨|吃着吃着发现更好吃
{P}'s favorite kind of dessert|{P}最喜欢哪种甜点|蛋糕|冰淇淋|派|曲奇或布朗尼
{P}'s most likely midnight snack|{P}半夜最可能吃什么|麦片|冰箱里的剩菜|甜的|那会儿早睡着了
{P}'s pizza order|{P}点披萨会点|纯芝士|意式辣香肠|料全加满|某种奇怪口味
How {P} takes coffee|{P}怎么喝咖啡|黑咖啡|加奶加糖|基本上就是奶昔|不喝咖啡，谢谢
The holiday food {P} waits for all year|{P}一年到头最盼着哪样节日大餐|火鸡之类的主菜|配菜|派|第二天的剩菜
How spicy does {P} like it?|{P}能吃多辣|一点辣都不行|微微辣|挺辣的|越辣越好，放马过来
{P}'s favorite taco topping|吃墨西哥卷饼，{P}最爱加什么|芝士|酸奶油|辣酱|全都要
{P}'s pancake style|{P}喜欢什么样的松饼|原味，加黄油和糖浆|里面夹巧克力豆|上面堆满新鲜水果|旁边必须配培根
The lunch sandwich {P} packs|{P}带的午餐三明治是|花生酱加果酱|火腿芝士|昨晚剩的披萨|冰箱里有什么夹什么
{P}'s favorite popcorn flavor|{P}最爱什么口味的爆米花|原味黄油|焦糖|芝士|多加盐，谢谢
The vegetable {P} would eat first|这些蔬菜，{P}会先吃哪个|胡萝卜条|四季豆|西兰花，没想到吧|玉米棒
{P}'s favorite kind of ice pop|{P}最喜欢哪种冰棍|樱桃味|橙子味|蓝色的，管它什么味|剩下什么吃什么
The birthday cake part {P} always wants|吃生日蛋糕，{P}永远想要|先吃奶油|中间那块|必须是边角那块|两块，毫不害臊
{P}'s go-to breakfast cereal|{P}早餐一般选哪种麦片|带棉花糖的|原味，脆脆的，低调|哪盒送的玩具最好选哪盒|超甜的，用超大碗装
{P} and the crust of the pizza|{P}怎么对待披萨边|全吃掉，一点不剩|留到最后吃|剩在盘子里|蘸点沙拉酱，保险
{P}'s drink with dinner|{P}吃晚饭喝什么|白开水|柠檬水|永远是牛奶|盒装果汁，多大都喝
{P}'s rule for the last cookie|只剩最后一块饼干了，{P}会|留给别人|马上拿走|掰成两半|问谁想先吃
{P}'s taste in mashed potatoes|{P}喜欢什么样的土豆泥|带颗粒的，乡村风|细腻，黄油香|泡在肉汁里|原味就好，谢谢
{P}'s favorite ice cream topping|{P}吃冰淇淋最爱加什么|彩色糖针|热巧克力酱|打发奶油|只要原味蛋筒，谢谢
{P}'s potion would taste like|{P}熬的魔药会是什么味|柠檬味|巧克力味|肉桂味|汤味
How {P} eats a sandwich|{P}怎么吃三明治|切成三角形|切成长方形|不切，两手捧着啃|把面包边剩下
{P}'s ice cream cone plan|{P}吃蛋筒冰淇淋|又快又干净|直接上牙咬，不怕冰|化得满袖子都是|要杯装加勺子，谢谢
If {P}'s house were made of food|{P}的房子要是用吃的盖，会是|姜饼|奶酪|华夫饼|不出周二就被吃光了
How {P} eats a plate of food|{P}吃一盘菜的顺序是|最好吃的留到最后|最好吃的先吃|吃完一样再吃下一样|全拌在一起
{P} opens the fridge|{P}打开冰箱，然后|想吃什么心里有数|盯着看半天|站在那儿就吃上了|关上，再打开看一遍
The snack {P} would pack for the Moon|去月球，{P}会带什么零食|花生酱三明治|水果|爆米花，看它飘起来|奶酪，好跟月亮比比
{P} at a table with only one fry left|桌上只剩最后一根薯条，{P}会|礼貌地问一句|一把抢走|早就盯着护着了|再点一份
{P}'s perfect picnic basket has mostly|{P}的完美野餐篮里大多是|三明治|水果和奶酪|甜点|这会儿估计全是蚂蚁
How {P} likes their toast|{P}喜欢什么样的吐司|微微热就行|烤到金黄|烤得很焦|料堆得像座山
A dish named after {P} would be|要是有道菜叫“{P}”，会是|暖心又暖胃|甜的|有点小辣|每次味道都不一样
{P} and the ketchup|{P}吃东西怎么加番茄酱|整整齐齐挤一小滩|什么都要加|换成芥末酱|酱不许碰到我的饭
{P} gets to pick the movie snack|看电影，{P}负责选零食，会选|黄油爆米花|巧克力糖|芝士玉米片|每样来一点
The last slice of cake is calling. {P} will|最后一块蛋糕在向{P}招手，{P}会|端起盘子就吃|公平地分给大家|留到明天|嘴上说不要，然后咬一口
{P}'s ice cream order|{P}去冰淇淋店会点|原味香草|只要是巧克力的|三个球，料加满|名字最离谱的那个
The cereal box has a prize inside. {P}|麦片盒里有赠品，{P}会|马上伸手进去掏|等它自己倒出来|送给别人|不管，先看包装盒
At a food truck festival, {P} lines up for|逛美食车集市，{P}会去排|墨西哥卷饼|烤肉|炸面团|最短的那队
{P}'s french fry dip of choice|{P}吃薯条蘸什么|番茄酱|田园沙拉酱|蛋黄酱或高级酱料|什么都不蘸
If {P} is cooking dinner tonight, expect|今晚{P}做饭，大概会吃到|意大利面|烧烤|拿早餐当晚餐|一通外卖电话
{P}'s popcorn habit|{P}吃爆米花的习惯是|斯斯文文，一次一颗|一大把一大把往嘴里塞|电影还没开始就吃光了|往里面拌糖果
Restaurant menus make {P}|一拿到餐厅菜单，{P}会|五秒就选好|一个字一个字看完|点跟上次一样的|问你点什么
{P} drops a cookie on the floor. Verdict?|{P}的饼干掉地上了，怎么办|五秒内捡起来还能吃|直接扔垃圾桶|先吹一吹|狗已经替TA决定了
The drink {P} reaches for on a hot day|大热天，{P}会拿哪种饮料|冰水|冰柠檬水|冰茶|超大杯水果冰沙
There's one clean plate and it's tiny. {P}|只剩一个干净盘子，还特别小，{P}会|多跑几趟|把吃的堆得高高的|洗个大的|直接在水槽边吃
{P} at a bake sale will|去烘焙义卖，{P}会|买一块布朗尼|整盘买走|要配方|主动报名试吃
Ordering at a drive-through, {P}|在得来速点餐，{P}会|早就想好要什么|盯着菜单牌发呆|改三次主意|把别人点的全忘了
How {P} eats halo-halo|{P}怎么吃菲律宾刨冰halo-halo|全搅匀，变成紫色的汤|先吃紫薯和焦糖布丁|一层一层小心地挖|把豆子分给别人
{P}'s sawsawan of choice|{P}吃饭最爱蘸什么|酱油加青柠汁|醋，加很多蒜和辣椒|虾酱，几乎什么都能蘸|永远是香蕉番茄酱
{P}'s perfect silog breakfast|来份菲律宾早餐：蒜香炒饭加煎蛋，{P}会配|腌牛肉|甜香肠|甜腌猪肉|再来一份炒饭，别的无所谓
At the street food cart, {P} goes for|路过街边小吃摊，{P}会选|鱼丸，蘸甜辣酱|橙色脆皮炸鹌鹑蛋|烤猪肠，刚出炉的|焦糖炸香蕉，先吃甜的
"Tahooo!" The taho vendor is outside. {P}|“豆花——！”卖豆花的来了，{P}会|穿着睡衣拿着碗就冲出去|要求多加西米|要求多加糖浆|也扯着嗓子喊一声“豆花——！”
How {P} eats a mango|{P}怎么吃芒果|切成小方块，用勺子吃|啃到只剩核，汁水到处流|吃青的，蘸点咸的|有人帮忙削皮才吃
There's plenty of rice left. {P}|饭还剩很多，{P}会|再盛一碗|盛第三碗，“就一点点”|留着明天做炒饭|吃饱了，但就是不下桌
{P}'s favorite season|{P}最喜欢哪个季节|春天|夏天|秋天|冬天
{P}'s favorite thing about Christmas|圣诞节，{P}最喜欢什么|好吃的|送礼物|收礼物|大家聚在一起
{P}'s ideal pet|{P}理想中的宠物是|狗|猫|稀奇古怪的|顶多养盆植物
{P}'s ideal weather|{P}心目中的完美天气是？|大太阳，热乎乎|凉爽清新|窝在家听雷雨|下雪
The gift {P} would love most|{P}最想收到哪种礼物？|亲手做的东西|数码小玩意|一次特别的体验|别客气，给现金就行
What {P} notices first about a house|走进一栋房子，{P}最先注意到什么？|厨房|窗外的风景|屋里的味道|书架
{P}'s dream home|{P}的梦想之家是？|海边小屋|市区公寓|养满动物的农场|远离人类的林间木屋
The compliment {P} would like best|{P}最爱听哪句夸奖？|你太逗了|你太聪明了|你人真好|你今天真好看
{P}'s ideal birthday|{P}理想中的生日怎么过？|办个大派对|和几个熟人吃顿饭|出门旅行|假装今天不是生日
{P}'s favorite color family|{P}最喜欢哪类颜色？|蓝色和绿色|红色和橙色|黑白灰|哪个最亮选哪个
{P}'s favorite time of day|一天当中，{P}最喜欢什么时候？|大清早|下午|日落时分|深夜
The music {P} turns up in the car|车里放到什么歌，{P}会把音量调大？|经典老歌|流行歌|摇滚|乡村或嘻哈
{P}'s favorite animal|{P}最喜欢的动物是？|海豚|大象|猫头鹰|树懒
{P}'s favorite number|{P}最喜欢的数字是？|7|13|0|无穷大
{P}'s favorite day of the week|一周里{P}最喜欢哪天？|星期六|星期五|星期一，就是这么怪|每一天都喜欢
{P}'s favorite place to read|{P}最喜欢在哪儿看书？|床上|舒服的椅子里|外面的大树下|有手电筒，哪儿都行
{P}'s favorite bedtime story|{P}最爱哪种睡前故事？|会学动物叫的搞笑故事|好玩的押韵故事|情节复杂的长篇|哪个最短听哪个
{P}'s favorite shape|{P}最喜欢的形状是？|圆形|正方形|三角形|五角星
{P}'s favorite pajamas|{P}最爱的睡衣是？|毛茸茸的连体睡衣|旧T恤|成套的睡衣|哪件干净穿哪件
{P}'s favorite place on a sunny day|大晴天，{P}最喜欢待在哪儿？|自家院子|公园|海滩|屋里，紧挨着空调
{P}'s favorite toy when little|{P}小时候最爱的玩具是？|毛绒玩具|积木|玩具小汽车|一个大纸箱
{P}'s favorite bird|{P}最喜欢的鸟是？|企鹅|鹦鹉|知更鸟|说实话，鸽子
{P}'s favorite flower|{P}最喜欢的花是？|向日葵|玫瑰|雏菊|蒲公英，虽然算杂草
{P}'s favorite hot drink|{P}最喜欢的热饮是？|热巧克力|热苹果汁|蜂蜜茶|睡前一杯热牛奶
{P}'s favorite kind of story|{P}最喜欢哪类故事？|冒险|悬疑|搞笑|自家人的真事
The sound {P} likes best|{P}最喜欢听什么声音？|海浪声|清晨的鸟叫|柴火噼啪响|什么声音都没有
{P}'s favorite spot in the house|家里{P}最爱待的地方是？|沙发|厨房|自己的床|谁也找不到的地方
The storybook creature {P} likes best|{P}最喜欢哪种童话生物？|龙|独角兽|美人鱼|善良的大巨人
{P}'s favorite thing in the night sky|夜空里{P}最喜欢看什么？|满月|流星|找北斗七星|自己的眼皮内侧
The costume box is open. {P} takes|装扮道具箱打开了，{P}会拿什么？|王冠|海盗帽|羽毛围巾|全都套身上
What {P} would collect|{P}会收藏什么？|石头和贝壳|书|迷你小摆件|别人的笔
{P}'s favorite kind of shoes|{P}最喜欢穿哪种鞋？|运动鞋|靴子|拖鞋|光脚最舒服
The museum piece {P} would sneak home|{P}想从博物馆偷偷带什么回家？|一套盔甲|一块恐龙骨头|一顶金王冠|那张长椅，坐着太舒服了
The small thing that makes {P}'s day|什么小事能让{P}开心一整天？|一个拥抱|听到最爱的歌|从口袋里翻出钱|捏泡泡纸
{P}'s favorite part of a parade|看花车游行，{P}最喜欢哪部分？|军乐队|花车|满天飞的糖果|赶在堵车前溜走
{P}'s favorite kind of joke|{P}最喜欢哪种笑话？|一问一答的敲门笑话|烂到家的谐音梗|铺垫很长的神反转|自己讲的
The instrument {P} would love to play|{P}最想学会哪种乐器？|钢琴|架子鼓|吉他|卡祖笛
The word {P} loves to hear|{P}最爱听到哪句话？|开饭啦！|恭喜恭喜|放假了|活动取消
{P}'s favorite kind of movie ending|{P}最喜欢哪种电影结局？|从此幸福地生活在一起|惊天大反转|爆笑大场面|能结束就行
The gadget {P} would hate to lose|{P}最怕弄丢哪样东西？|手机|耳机|电视遥控器|电动开罐器
{P}'s favorite kind of weekend outing|周末出门，{P}最喜欢去哪儿？|动物园|农贸市集|图书馆|去旧货摊淘宝
The movie character {P} would want as a buddy|{P}最想跟哪种电影角色做朋友？|睿智的巫师|会说话的动物|勇敢的超级英雄|傻乎乎的机器人
The blanket {P} would choose|{P}会选哪条毯子？|超大毛绒毯|手工拼布被|带袖子的懒人毯|你正盖着的那条
The smell {P} loves most|{P}最喜欢什么味道？|刚出炉的曲奇|雨后的空气|刚割过的草地|新拆的一盒蜡笔
Which would {P} happily watch all afternoon?|哪种节目{P}能美美地看一下午？|动画片|烘焙比赛|自然纪录片|旧房大改造
{P}'s favorite ride at the fair|游乐园里{P}最喜欢玩什么？|摩天轮|碰碰车|旋转木马|转到想吐的那个
{P}'s favorite kind of mail|{P}最想在信箱里收到什么？|手写贺卡|惊喜包裹|远方寄来的明信片|能圈圈画画的商品目录
The school subject {P} enjoys most|{P}最喜欢哪门课？|数学|美术|科学|午饭
On a rainy day, {P}'s first choice is|下雨天，{P}的首选是？|电影连着看|看本好书|拼图或玩游戏|出去踩水坑
The creature from Lola's stories {P} would like to meet|菲律宾外婆故事里的精怪，{P}最想见哪个？|住在树上的巨人kapre|马头怪tikbalang，想骑一圈|仙女diwata，想许个愿|小矮人duwende，个小脾气大
The ulam that makes {P} run to the table|哪道菲律宾菜能让{P}飞奔到餐桌？|酸汤sinigang，要特别酸|卤肉adobo，隔夜更香|花生炖牛尾配虾酱|脆皮炸鸡
The kind of OPM {P} turns up loud|{P}会把哪种菲律宾歌曲开到最大声？|听着有点心痛的情歌|90年代菲律宾摇滚|P-pop，还得跟着跳|外公收音机里的搞笑歌
{P}'s favorite part of a Filipino school day|在菲律宾上学，一天里{P}最喜欢什么？|升旗仪式，手放胸口|课间，吃自带的零食|给老师当小帮手|放学铃响的那一刻
{P}'s favorite button on the remote|遥控器上{P}最爱按哪个键？|音量加|静音|下一集|关机，该睡觉了
{P}'s role in the family|{P}在家里是什么角色？|总策划|开心果|和事佬|捣蛋鬼
What {P} does at family gatherings|家庭聚会上，{P}一般在干嘛？|做饭或在厨房帮忙|讲陈年往事|陪孩子或宠物玩|在沙发上睡着了
How {P} answers a phone call|{P}怎么接电话？|秒接|等它响完，再发消息|永远转语音信箱|开免提，大家一起听
{P}'s texting style|{P}发消息是什么风格？|就回一个字|一写一大段|全是表情包和动图|三天后才回
The favor {P} is best at|找{P}帮哪种忙最靠谱？|开车接送|修东西|听你倾诉|借钱
What {P} would be famous for in the family|{P}在家族里会因为什么出名？|一段传奇故事|一道拿手菜|永远都有理|离谱的方向感
How {P} shows love|{P}怎么表达爱？|拥抱|给好吃的|互相打趣|默默帮人做事
When someone has a secret, {P}|别人告诉{P}一个秘密，然后呢？|带进棺材里|只告诉一个人|一不小心说漏嘴|早就知道了
In the group chat, {P} is|在群聊里，{P}是哪种人？|挑起话题的|狂发表情包的|默默潜水的|早就设了免打扰的
{P}'s advice is usually|{P}给的建议通常怎么样？|很有智慧|很好笑|没人问也要给|听我说的，别学我做的
{P}'s job at family game night|家庭游戏之夜，{P}负责什么？|记分|现编新规则|稍微耍点赖，图个乐|玩到一半睡着
{P} and sharing the TV remote|说到共用遥控器，{P}会？|公平轮流用|死死护住|马上交出来|忘了就在自己手里
{P}'s favorite family tradition|{P}最喜欢哪个家庭传统？|周六早上吃松饼|睡前讲故事|饭后玩桌游|在车上唱搞怪歌
{P}'s best quality as a listener|{P}听人说话时，最大的优点是？|有耐心|笑点接得刚刚好|安静又沉稳|每个细节都记得
{P} on a family walk|全家散步时，{P}在干嘛？|走在最前面带路|远远落在后面|看见石头就停下研究|负责拿水壶
{P} opening birthday presents|{P}怎么拆生日礼物？|慢慢地拆|撕得满地都是纸|把包装纸留着|先看礼物卡片
{P} on a long car ride with everyone|全家开车出远门，{P}是？|看地图的导航员|管歌单的DJ|零食总管|睡着的乘客
{P} at the family dinner table|全家围着吃晚饭，{P}会？|早早申请离席|讲最长的故事|偷偷喂狗|给大家传面包
If the family were a band, {P} would be|如果全家组个乐队，{P}是？|主唱|鼓手|摇铃鼓的|卖周边T恤的
How {P} says goodbye|{P}怎么跟大家告别？|随手一挥|挨个拥抱|在门口再聊一小时|一声不吭就消失
What {P} would whisper to you in a quiet place|在安静的地方，{P}会凑过来跟你说什么悄悄话？|一句暖心话|一个笑话|我饿了|没有，{P}根本不会小声说话
The family would send {P} to make peace with|家里会派{P}去跟谁讲和？|一条龙|暴脾气邻居|死活不睡的小娃|池塘边那只大鹅
{P}'s hugs are|{P}的拥抱是什么样的？|抱一下就松|又久又暖|骨头都要断了|更像拍拍背
What {P} would teach the little ones|{P}会教小朋友什么？|怎么烤点心|怎么修东西|怎么变勇敢|怎么发出怪声
What people come to {P} for|大家来找{P}，一般图什么？|听听建议|笑一笑|要个抱抱|蹭好吃的零食
In the family escape room, {P} would|全家玩密室逃脱，{P}会？|一个人全解开|负责指挥|找到线索却坐在屁股底下|先拉拉门试试
{P} on a team is|{P}在团队里是？|队长|啦啦队|秘密武器|吉祥物
{P} hears a funny story for the tenth time|同一个笑话{P}听到第10遍，会？|笑得像第一次听|礼貌微笑|抢着把结尾说了|讲的人就是{P}
Something breaks in the next room. {P}|隔壁房间有东西碎了，{P}会？|跑过去帮忙|大喊“都没事吧？”|大喊“不是我！”|就是{P}打碎的
The family crest {P} designs would show|{P}设计的家族徽章上会有什么？|一头狮子|一棵大树|一块披萨|正在挥手的{P}
How {P} picks a movie for the whole family|{P}怎么给全家挑电影？|大家投票|放一部老片子|{P}说了算，没得商量|一直翻到该睡觉
{P} looking at old family photos|翻家里的老照片，{P}会？|看得眼眶湿润|笑话当年的发型|每个人都叫得出名字|要求烧掉其中一张
When a relative needs tech help, {P}|亲戚的手机电脑出毛病了，{P}会？|几秒搞定|先关机重启试试|偷偷上网查|出毛病的就是{P}自己
In a family photo, {P} is usually|拍全家福时，{P}通常在？|完美微笑|闭眼|做鬼脸|镜头后面拍照
A friend is feeling blue. {P} brings|朋友心情不好，{P}会带来什么？|一双认真听的耳朵|好吃的|故意讲的冷笑话|一整套行动方案
When company is coming in ten minutes, {P}|客人还有10分钟就到，{P}会？|旋风式大扫除|把东西全塞进柜子|点个香薰蜡烛|稳如泰山
{P}'s way of settling an argument|{P}怎么解决争论？|好好谈谈|石头剪刀布|上网查答案|请大家吃甜点
At a party full of new people, {P}|派对上全是陌生人，{P}会？|把所有人认识一遍|只跟一个朋友待着|去找狗玩|帮忙收拾，假装很忙
A relative starts showing vacation slides. {P}|亲戚开始放旅游照片了，{P}会？|问得特别认真|在旁边搞笑配音|溜去多拿点零食|第3张就睡着了
Asked to make a toast, {P}|被请上去致祝酒词，{P}会？|说真心话|5个字讲完|说着说着眼泪汪汪|一直讲到菜都凉了
{P}'s move when someone else is telling a story|别人讲故事时，{P}会？|认真听|帮忙补充细节|猜结局|表示自己有个更精彩的
Helping a friend move furniture, {P}|帮朋友搬家，{P}负责什么？|扛重东西|在旁边指挥|打包易碎品|试坐沙发
{P}'s birthday present wrapping skills|{P}包生日礼物的手艺怎么样？|边角笔挺，还系丝带|包住就行|每次都用礼品袋|主要靠胶带
With little kids around, {P} becomes|身边有小朋友时，{P}会变成？|讲故事大王|人形大马|纪律委员|最大的那个孩子
When plans get canceled, {P} tells friends|约好的活动取消了，{P}会跟朋友说什么？|好可惜，改天再约|没事没事！|心里偷着乐|那来我家吧
{P} gets a gift they don't like. Their face says|{P}收到不喜欢的礼物，脸上写着？|哇，我好喜欢！|有意思……|一个非常坚强的微笑|小票还在吗？
The titas are asking nosy questions again. {P}|七大姑八大姨又开始打听了，{P}会？|乐呵呵地有问必答|把话题转到吃的|躲进厨房帮忙|打听的人就是{P}
The party is over and it's time to pack leftovers. {P}|聚会散场，该打包剩菜了，{P}会？|自带了饭盒|推辞三次，然后收下|给每位客人都装一袋|先看烤乳猪还有没有剩
{P} in the family group chat at 6 a.m.|早上6点的家族群里，{P}在干嘛？|发带玫瑰花的“早上好”|发早餐照片|问今天中午谁一起吃饭|还在睡，87条未读
{P} gets a new Filipino nickname. It's|{P}有了个菲律宾式小名，是哪种？|叠字的，比如Ting-Ting|外公外婆名字的合体|吃的，比如“烧包”|就叫“老幺”，多大都这么叫
The whole family gets matching T-shirts. {P}|全家统一发了亲子T恤，{P}会？|就是设计师本人|连穿一星期|藏在外套里面穿|要件大号的当睡衣
{P}'s Halloween costume style|{P}的万圣节装扮是什么风格？|临时披床单扮鬼|精心手工制作|买现成的，还很得意|拒绝变装，只管发糖
The Thanksgiving dish {P} volunteers to bring|感恩节聚餐，{P}会主动带什么？|面包店买的小餐包|一个没人点的派|焗烤四季豆|装满饮料的冰桶
{P}'s New Year's Eve plan|{P}的跨年夜怎么过？|9:30就睡了|去市中心参加大派对|在门口看烟花|穿着睡衣倒数
{P}'s favorite part of the Fourth of July|美国国庆节，{P}最喜欢什么？|烟花|热狗|游行|今年第一次下水游泳
{P}'s Valentine's Day tradition|{P}的情人节传统是？|给每个人发巧克力|给全班同学写贺卡|披萨配电影|默默吃掉剩下的糖
The Easter basket {P} would fill|{P}会往复活节篮子里装什么？|巧克力蛋|软糖豆|系着大蝴蝶结的东西|柜子里剩什么装什么
{P}'s favorite Halloween candy|{P}最喜欢哪种万圣节糖果？|巧克力棒|虫虫软糖|花生酱巧克力杯|那种小盒葡萄干
{P}'s Thanksgiving nap spot|感恩节吃撑了，{P}会在哪儿打盹？|躺椅上|沙发上|餐桌底下|离派近的任何地方
On Halloween night, {P} would most likely be|万圣节晚上，{P}最可能在干嘛？|给小朋友发糖|跟一大群人去要糖|看恐怖片|8点就上床了
{P}'s Christmas morning style|{P}的圣诞节早晨是什么样的？|比谁都起得早|睡懒觉，再喝咖啡|礼物一件一件慢慢拆|穿着睡衣吃早餐，不着急
On the day after Thanksgiving, {P} is|感恩节第二天，{P}在干嘛？|天没亮就去抢购|拿剩菜当早餐|看游行重播|中午了还在睡
{P}'s most likely holiday disaster|过节时{P}最可能闯什么祸？|把面包烤糊|礼物放哪儿全忘了|忘了做蔓越莓酱|躲进储藏室不出来
The holiday lights {P} would put up|{P}会挂哪种节日彩灯？|素雅的白色小灯|所有颜色一起上|疯狂闪烁的那种|孤零零的一串
The holiday movie {P} watches every year|{P}每年过节必看哪种电影？|经典动画|温馨爱情片|爆炸不断的动作片|有会说话的雪人那种
The holiday {P} would celebrate on the moon|{P}会在月球上过什么节？|万圣节|感恩节|某个人的生日|所有节日一起过
{P}'s favorite holiday cookie|{P}最喜欢哪种节日饼干？|姜饼人|撒满彩糖的糖霜饼干|花生酱巧克力饼干|底下烤糊了也照吃的
In Santa's workshop, {P} would be|在圣诞老人的工坊里，{P}会负责什么？|做玩具|包礼物|喂驯鹿|试吃饼干
{P} finds a present with their name on it, a week early|{P}提前一周发现了写着自己名字的礼物，会？|乖乖等着|轻轻摇一摇|偷看完再包回去|对着镜子练习惊喜表情
{P} on Christmas Eve|平安夜里，{P}在干嘛？|兴奋得睡不着|还在包礼物|竖着耳朵听驯鹿的蹄声|8点就睡着了
Which Halloween candy {P} trades away|{P}会把哪种万圣节糖换给别人？|酸的|椰子味的|甘草糖|一颗都不换，别碰
{P}'s job at Thanksgiving|感恩节那天，{P}负责什么？|做饭|摆餐具|试吃|带头打盹
{P}'s New Year's resolution lasts|{P}的新年计划能坚持多久？|一整年|到2月|大概3天|{P}从来不定计划
At midnight on New Year's Eve, {P} is|跨年零点，{P}在干嘛？|大声倒数|见人就抱|敲锅敲盆|打呼噜
When the fireworks start, {P}|烟花一放，{P}会？|一直“哇——”|挥着仙女棒|安抚狗狗|捂住两只耳朵
{P} on April Fools' Day|愚人节这天，{P}是？|整人大师|谁骗都上当|谁也不信|忘了今天几号
{P} on an egg hunt|找复活节彩蛋时，{P}是什么样？|又快又狠|帮小朋友一起找|翻出了去年的蛋|边找边吃
How early {P} is ready for holiday music|多早放圣诞歌，{P}能接受？|一年四季都行|万圣节第二天|感恩节之后|最早12月24日
The ornament {P} loves most is|{P}最爱圣诞树上哪个挂饰？|年头最久的|最闪的|小朋友亲手做的|被猫弄坏的那个
If {P} got a gift they already have|{P}收到一件自己已经有的礼物，会？|装得超级惊喜|委婉地说出来|现在有两个了，太好了！|明年再送回去
{P} building a gingerbread house|{P}怎么搭姜饼屋？|严格照图纸|糖霜糊得到处都是|材料全用在屋顶上|先把大门吃了
What {P} would leave out for Santa|{P}会给圣诞老人留什么？|饼干和牛奶|一张感谢卡|给驯鹿的胡萝卜|一份整改意见
A holiday invented by {P} would be all about|如果{P}发明一个节日，主题会是？|睡衣|松饼|宠物|清静
{P} and an ugly holiday sweater|说到丑丑的圣诞毛衣，{P}会？|有好几件|拍照时才穿|会发光的才穿|什么意思，哪里丑了？
{P}'s holiday decorating style|{P}布置节日装饰是什么风格？|简单有品位|把店里的灯全买下来|纯手工制作|去年的还没拆
When does {P} start holiday shopping?|{P}什么时候开始买圣诞礼物？|夏天|11月初|过节那一周|最后一刻，在加油站买
Stockings are stuffed! What does {P} dig for first?|圣诞袜塞满了！{P}先掏什么？|糖果|小玩具|袜子尖里的橘子|你袜子里的东西
{P} has a secret present hidden. Where?|{P}把一份礼物藏起来了，藏在哪儿？|衣柜最里面|床底下|藏得太好，自己也找不到了|就摆在那儿，盖条毯子
After the big holiday meal, {P} will|节日大餐吃完，{P}会？|睡一觉|出去散步|帮忙洗碗|再去盛一盘
Someone hands {P} a lit sparkler. {P}|有人递给{P}一根点着的仙女棒，{P}会？|在空中写自己的名字|伸直胳膊，离得远远的|给每个人都发一根|宁愿站在门口鼓掌
{P} finds a rock-hard jelly bean from last spring|{P}翻出一颗去年春天的软糖，硬得像石头，会？|照吃不误|扔掉|当文物收藏|请朋友吃
When carols start playing, {P}|圣诞歌一响起，{P}会？|从头到尾大声唱|跟着哼|现编歌词|问是不是放得太早了
Carving pumpkins, {P} makes|{P}刻的南瓜灯是什么样的？|经典的龇牙笑脸|精雕细琢的杰作|歪歪扭扭的惊喜|弄得一团糟，然后放弃
The turkey is running two hours late. {P}|火鸡要晚两小时才能好，{P}会？|先端点小吃出来|不停去看烤箱|张罗大家打牌|先吃派
Trick-or-treat candy rules: {P} will|万圣节要来的糖，{P}会怎么处理？|省着吃好几个月|拿去换自己爱吃的|一晚上吃光|收一笔“家长税”
The gift exchange has one great prize. {P}|交换礼物时有一件超级大奖，{P}会？|毫不留情地抢过来|让给别人开心|盘算一次妙招交换|最后抱回一根蜡烛
Hanging the outdoor lights, {P}|在屋外挂彩灯，{P}会？|像工程师一样规划|随便挂挂|解线团解一小时|扶着梯子看别人挂
The holiday {P} would make twice a year|{P}想让哪个节一年过两次？|圣诞节|万圣节|感恩节|自己的生日
A fruitcake arrives at the door. {P} will|有人送来一个硬邦邦的水果蛋糕，{P}会？|开心地切一块|转送给别人|拿来顶门|问这到底是什么
Guessing what's in a wrapped box, {P} is|猜盒子里包着什么礼物，{P}是哪种人？|次次猜对|错得离谱|偷看的那个|坚决不猜，要留惊喜
The first snow arrives. {P} will|今年第一场雪来了，{P}会？|冲出门去|煮热可可|隔着窗户拍照|开始数日子盼春天
It's September 1. {P}|9月1日了，菲律宾人开始过圣诞季，{P}会？|早就在放圣诞歌了|晚饭前就把树立好|嘴上说太早，转头就跟着哼|开始列谁欠自己礼物
Nine mornings of simbang gabi. {P}|菲律宾圣诞前要连赶9天清晨弥撒，{P}会？|9天全勤|最多撑3天|只去最后一天，还一脸骄傲|其实是冲着米糕去的
{P}'s order at the stall after simbang gabi|清晨弥撒结束，{P}会在小摊上买什么？|烤米糕，多加咸蛋|紫糯米糕，多撒椰丝|暖身的热姜茶|每样来一份，打包
At noche buena, {P}'s plate fills up first with|菲律宾的平安夜大餐，{P}先往盘里装什么？|火腿和红球奶酪|加热狗的甜味意面|炸春卷，堆成一座塔|水果沙拉，正餐往后排
Monito-monita theme: "something soft." {P} brings|交换礼物的主题是“软软的东西”，{P}会带什么？|蓬松的枕头|一条小毛巾|一袋棉花糖|还热乎的小面包
{P} gets a mug at monito-monita, again|交换礼物，{P}又收到一个马克杯，会？|照样喜欢|加入马克杯收藏|包好，明年送出去|自己送的也是杯子，扯平了
In a caroling group, {P} is the one who|一群人挨家挨户唱圣诞歌，{P}是哪个？|摇瓶盖铃鼓的|嗓门最大，歌词只会一半|一脸严肃抱着钱罐的|狗一叫就先跑的
Christmas Day, and the inaanaks are at the gate. {P}|圣诞节，干儿子干女儿们都堵在门口了，{P}会？|早就备好崭新的钞票|发糖，再来个大拥抱|让他们先挨个唱首歌|突然“不在家”
The parol {P} makes for the school contest|学校比赛做圣诞星星灯笼，{P}会交什么？|贝壳做的，能进博物馆|竹子糊彩纸，经典款|全用旧吸管和瓶子做的|其实是全家人代工的
{P}'s noisemaker on New Year's Eve|跨年夜要制造噪音，{P}用什么？|整条街最长的喇叭|外婆最好的饭锅加汤勺|自行车后面拖一串罐头|干吼，不花钱
There must be 12 round fruits for New Year. {P}|菲律宾人过新年要摆12种圆水果，{P}会？|在菜市场找齐12种|一串葡萄就当12种|往桌上加个篮球|零点前就吃掉了第7种
{P}'s lucky outfit for media noche|菲律宾人跨年要穿圆点招财，{P}会穿什么？|从头到脚都是圆点|睡衣，圆扣子也算|一身红，口袋塞满硬币|12月31日哪件干净穿哪件
On the day of the town fiesta, {P}|镇上过节，家家摆宴席，{P}会？|连吃5家|给100位客人做饭|跟着军乐队满街跑|午饭和下一顿午饭之间睡一觉
In the Santacruzan parade, {P} would be|菲律宾五月花节游行，{P}会是？|挥手像巨星的花节女王|穿着礼服狂冒汗的男伴|举花拱门的人|在路边拍了400张照片的人
When the family spends Undas at the cemetery, {P}|全家去墓园过诸圣节，{P}会？|带够三家人吃的饭菜|拿蜡烛油搓个球|讲鬼故事|找错排，迷路了
Everyone must dance at the Christmas party. {P}|圣诞派对上人人都得跳舞，{P}会？|就是编舞的人|站C位，笑容灿烂|躲在最后一排|5分钟前才学会动作
Jose Mari Chan starts playing at the mall. {P}|商场放起了菲律宾“圣诞歌王”Jose Mari Chan的歌，{P}会？|跟着唱，一字不差|起鸡皮疙瘩：圣诞到了！|突然想起礼物清单|看看日历：这才8月啊
The fiesta game {P} would win|菲律宾节庆游戏里，{P}能赢哪个？|爬油竹竿，直冲到顶|套袋跳，遥遥领先|蒙眼砸陶罐|跳起来抢吊着的奖品，手长就是好
At Sinulog or Ati-Atihan, you'd find {P}|菲律宾圣婴节狂欢，你会在哪儿找到{P}？|在街上跳一整天|满脸都是彩绘|到处找烤乳猪|窗边扇着扇子看热闹
It's the Holy Week long weekend. {P} is|菲律宾圣周长假，{P}在哪儿？|在海边，跟所有人挤一起|在家，享受空荡荡的城市|在乡下陪外婆|还堵在出城的路上
It's January and there's still queso de bola. {P}|都1月了，过节的红球奶酪还没吃完，{P}会？|夹进小面包里|烤成奶酪甜面包|在地上滚着玩|一片一片干吃
{P}'s part in the Buwan ng Wika program|菲律宾学校办国语月演出，{P}的节目是？|声情并茂地朗诵诗歌|跳竹竿舞，一下都没夹到|穿传统服装走秀|负责带米糕点心
Waiting for noche buena at midnight, {P}|等着零点吃平安夜大餐，{P}会？|精神十足，一直打牌|10点就在沙发上睡着|不停“试吃”火腿|每5分钟问一次几点了
Christmas Day means film festival movies. {P} picks|菲律宾圣诞节流行全家看电影，{P}选哪部？|无厘头喜剧|恐怖片，大过节的！|家庭催泪片，纸巾备好|哪部排队短看哪部
In the Philippines, kids jump at midnight on New Year to grow taller. {P} would|菲律宾小孩跨年零点要蹦高，说是能长个儿，{P}会？|跳得比谁都高|从沙发上跳，好多长一截|边跳边拿着零食|说“我够高了”，坐着不动
On the holiday video call with faraway family, {P}|过节跟远方的家人视频，{P}会？|只露出一个额头|把手机传给每个人|嗓门大到不用手机也行|直播介绍一桌子菜
The camera timer is set for the holiday photo. {P}|拍节日合照，相机定时开始了，{P}会？|按完就狂奔回来|每次都闭眼|喊“再来张搞怪的！”|嘴里还在嚼
Time to open gifts. {P} and the wrapping paper|拆礼物了，{P}会拿包装纸怎么办？|叠好下次再用|团成一个大纸球|把丝带戴身上|太漂亮了，到现在还没舍得拆
In a secret gift swap, {P}|玩匿名送礼物，{P}会？|从来没被发现过|不到一小时就告诉别人了|留的线索多得离谱|忘了自己抽到谁
{P} hosts the holiday party. The guests remember|{P}办节日派对，客人记得最牢的是？|堆成山的吃的|奖品搞笑的游戏|超大声的音乐|走时还打包了剩菜
{P} would rather|{P}宁愿选哪个？|连坐两次过山车|打赌输了吃条虫子|当着所有人独唱|在家看本好书
When the lights go out, {P}|突然停电了，{P}会？|抓起手电筒去查看|坐在沙发上喊救命|开始讲鬼故事|该干嘛干嘛
{P}'s bravest move on the playground|在游乐场，{P}最勇敢的一招是？|滑最高的滑梯|倒挂在单杠上|从最高的台子上跳下来|荡一整天秋千
At the top of a big drop ride, {P}|跳楼机升到最顶上，{P}会？|全程睁大眼睛|全程尖叫|闭上眼，等结束再说|压根就没上去
{P} spots a snake on the trail|{P}在山路上看见一条蛇，会？|远远拍张照|绕一大圈走过去|愣住，然后继续走|让后面的人去处理
{P} walks onstage in front of a crowd|{P}走上台，面对一大群观众，会？|马上跟大家挥手|忘光台词，然后笑场|干脆跳段搞怪舞|腿在抖，但漂亮收尾
A mouse runs across the kitchen floor, and {P}|一只老鼠从厨房跑过，{P}会？|跳到椅子上|抄起扫帚|冷静观察它跑哪儿去了|尖叫着关上门
The scariest movie {P} will watch|{P}敢看的最恐怖的电影是？|有僵尸的都行|有友善小幽灵的|带反转的悬疑片|只看动画片，谢谢
Facing a big pile of leaves, {P}|面前有一大堆落叶，{P}会？|一头扎进去|大喊一声跳进去|先伸一只脚试试深浅|站在旁边欣赏
Asked to climb the tall tree, {P}|让{P}去爬那棵大树，{P}会？|一直爬到树顶|爬到一半，挥挥手|要一架梯子|开心地在地面当监工
A weird noise in the night. {P}|半夜传来怪声，{P}会？|起来去看看|派别人去|躲进被窝|呼噜照打，没听见
One night in a haunted house. {P} would|要在鬼屋过一夜，{P}会？|到处找鬼|整晚不敢睡|10分钟就走|请鬼小声点
A bear walks into the campsite. {P}|一头熊走进了营地，{P}会？|保持冷静|爬上野餐桌|人已经在车里了|让它先擦擦脚
On a wobbly rope bridge, {P}|走在摇摇晃晃的吊桥上，{P}会？|蹦蹦跳跳过去|目不斜视|爬着过|故意晃得更厉害
The magician needs a volunteer. {P}|魔术师要找一位观众上台，{P}会？|人已经在台上了|慢慢举起手|指指旁边的人|滑到座位底下
{P} on ice skates for the first time|{P}第一次滑冰，会？|嗖地滑出去|抱着墙不放|一手拉一个人|负责看管热巧克力
There's a dark cave. {P} goes in|前面有个黑漆漆的山洞，{P}什么情况下会进去？|打着手电走第一个|走在队伍中间|有人牵着手才行|里面有礼品店才行
{P} has to sing a solo right now|{P}现在必须独唱一首，反应是？|终于等到了！|行吧，就唱一段|大家一起唱才行|嗓子突然疼起来了
The biggest waterslide in the park. {P}|面对园里最大的水滑梯，{P}会？|连滑5次|滑一次，为了拍照|爬上去，再走下来|还是去漂流河躺着吧
A goose is chasing {P}. {P}|一只大鹅正在追{P}，{P}会？|站住不动，正面对峙|跑得飞快|扔块面包，听天由命|冲它嘎嘎叫回去
A free ticket on the first flight to Mars. {P} says|白送一张首班去火星的票，{P}会说什么？|什么时候出发？|您先请|有返程票吗？|上面有厕所吗？
The hottest pepper in the world. {P}|面对全世界最辣的辣椒，{P}会？|整个吃下去|舔一口|光看着就想喝牛奶|塞进别人的三明治里
{P} letting a friend cut their hair|朋友要给{P}剪头发，{P}会说？|行啊，随便剪|就修一点点|先把帽子准备好|绝不会有下次了
Thunder shakes the windows. {P}|雷声震得窗户直响，{P}会？|跑出去看|数闪电和雷声隔几秒|跟狗一起躲起来|完全没注意到
Swimming with sharks, {P} would be|要和鲨鱼一起游泳，{P}会在哪儿？|正在摸鲨鱼|安全地待在笼子里|在船上拿着相机|在另一个省
The emperor has no clothes on. {P}|皇帝没穿衣服，{P}会？|大声说出来|悄悄告诉朋友|递给他一条毛巾|说“这颜色真好看！”
A bee flies into the car. {P}|一只蜜蜂飞进了车里，{P}会？|淡定地开窗|僵住，像座雕像|手舞足蹈加尖叫|强烈要求靠边停车
The diving board is very tall. {P} decides to|跳水台特别高，{P}决定？|抱膝跳，砸个大水花|来个花式空翻|考虑一下午|顺着梯子爬下来
Fake skeletons jump out at {P}, who|假骷髅突然蹦出来吓{P}，{P}会？|当面笑出声|先尖叫，再大笑|死死抓住别人的衣服|转身就走
Someone offers {P} a friendly snake to hold|有人让{P}抱抱一条温顺的蛇，{P}会？|好啊，直接挂脖子上|用一根手指摸摸|远远拍张照|人已经跑到停车场了
{P} enters a super hot chili contest. Then what?|{P}报名参加吃辣大赛，结果呢？|捧回奖杯|尝一滴就退赛|边哭边吃|要了碗清汤面
{P} spots a tiny lizard in the bathroom. Plan?|{P}在浴室发现一只小壁虎，怎么办？|轻轻抓住它|给它起个名字|站到浴缸边上|从此再也不用那间浴室
Ziplining over a canyon sounds to {P} like|坐滑索飞越峡谷，{P}觉得怎么样？|人生最棒的一天|吓人，但值得|看别人玩挺好|想都别想
Time for a shot at the doctor. {P}|要打针了，{P}会？|眼都不眨一下|把头扭开|问100个问题|马上就要小贴纸奖励
Trying a food with tentacles, {P} would|端上来一道带触手的菜，{P}会？|吃完还要一份|尝一口|用叉子戳戳看|藏进餐巾纸里
{P} has to ask a stranger for directions|{P}得找陌生人问路，会怎样？|小意思，最爱聊天了|先在心里排练一遍|派别人去问|宁可一直迷路
Riding a horse for the first time, {P}|{P}第一次骑马，会？|大喊“驾！”|坐得一动不动|温柔地跟马聊天|还是去骑小矮马吧
A glass floor at the top of a tower? {P} will|高塔顶上是玻璃地板，{P}会？|在上面蹦|慢慢挪出去|只敢看天花板|抱住最近的墙
Who checks under the bed? {P} says|谁去看看床底下有没有怪物？{P}会说？|交给我|我们一起去|派猫去|什么床底？我只管睡床上
The ipis can fly! {P}|蟑螂居然会飞！{P}会？|举起拖鞋瞄准|把房子让给蟑螂|站在椅子上尖叫|淡定地拿水瓢扣住
Someone hands {P} a warm balut|有人递给{P}一颗热乎乎的毛鸭蛋，{P}会？|吸汤撒盐，全部吃光|紧闭双眼吃下去|只喝里面的汤|很有礼貌地传给下一个人
Walking past a big old balete tree at night, {P}|晚上路过一棵阴森的老榕树，{P}会？|小声说“借过借过”|撒腿就跑，绝不回头|告诉大家树里住着谁|停下来自拍
The neighbor's rooster is staring at {P}. {P}|邻居家的公鸡正盯着{P}，{P}会？|瞪回去|绕到马路对面|请它吃点米|抢先打鸣
If {P} were a kind of sandwich|如果{P}是一种三明治，会是？|花生酱果酱三明治|芝士热三明治|火鸡黑麦三明治|冰淇淋三明治
If {P} were a kind of dinosaur|如果{P}是一种恐龙，会是？|霸王龙|三角龙|友善的雷龙|端着大盘子的剑龙
If {P} were a kind of hat|如果{P}是一顶帽子，会是？|棒球帽|牛仔帽|派对尖顶帽|毛线帽
If {P} were a kind of musical instrument|如果{P}是一种乐器，会是？|架子鼓|尤克里里|卡祖笛|大号
If {P} were a kind of tree|如果{P}是一种树，会是？|橡树|松树|棕榈树|柳树
If {P} were a kind of board game|如果{P}是一种桌游，会是？|跳棋|五颜六色的糖果赛跑棋|拼图|扭成一团的扭扭乐
If {P} were a kind of planet|如果{P}是一颗行星，会是？|木星，又大又闹腾|土星，自带光环|火星，火红爱冒险|当然是地球
If {P} were a kind of pet|如果{P}是一种宠物，会是？|小狗|仓鼠|金鱼|什么都学舌的鹦鹉
If {P} were a kind of zoo animal|如果{P}是动物园里的动物，会是？|狮子|树懒|企鹅|荡来荡去的猴子
If {P} were a kind of shoe|如果{P}是一双鞋，会是？|运动鞋|雨靴|凉鞋|毛绒拖鞋
If {P} were a kind of cloud|如果{P}是一朵云，会是？|圆滚滚、蓬松松的|灰蒙蒙、下小雨的|薄薄的一缕|长得像龙的
If {P} were a kind of sport|如果{P}是一项运动，会是？|足球|游泳|体操|保龄球
If {P} were a kind of ice cream flavor|如果{P}是一种冰淇淋口味，会是？|香草|巧克力碎|薄荷巧克力|泡泡糖
If {P} were a clock|如果{P}是一座钟，会是？|老式落地钟|布谷鸟钟|吵死人的闹钟|永远差10分钟的钟
If {P} were a slice of cake|如果{P}是一块蛋糕，会是？|浓郁巧克力蛋糕|经典香草蛋糕|鲜艳的彩虹蛋糕|被人咬了一口的那块
If {P} were a piece of furniture|如果{P}是一件家具，会是？|舒服的单人沙发|结实的桌子|摇椅|从来不叠被子的床
If {P} were a kind of light|如果{P}是一种灯光，会是？|温馨的烛光|迪斯科球|灯塔|时亮时不亮的手电筒
If {P} were a treasure|如果{P}是一件宝藏，会是？|一箱金子|神秘的古老地图|一枚完美的贝壳|一颗闪亮亮的纽扣
If {P} were a cookie|如果{P}是一块饼干，会是？|巧克力曲奇|燕麦葡萄干饼干|撒满彩糖的精致款|碎掉的那块
If {P} were a plant|如果{P}是一株植物，会是？|向日葵|高大的橡树|开着花的仙人掌|怎么养都养不死的那盆
If {P} were a magic object|如果{P}是一件魔法道具，会是？|水晶球|飞毯|魔法棒|住着瞌睡精灵的神灯
If {P} were a punctuation mark|如果{P}是一个标点符号，会是？|感叹号！|问号？|淡定的小句号。|省略号……
If {P} were a kind of door|如果{P}是一扇门，会是？|永远敞开的门|吱呀作响的老门|书架后面的暗门|旋转门
If {P} were a jungle creature|如果{P}是丛林里的动物，会是？|机灵的猴子|优雅的美洲豹|五彩斑斓的青蛙|挂在树上硬撑的树懒
If {P} were a cartoon sound effect|如果{P}是一个动画片音效，会是？|咚——弹！|嗖！|当当当当！|呼噜呼噜
If {P} were a body of water|如果{P}是一片水，会是？|平静的湖|奔腾的河|深蓝的大海|小朋友最爱踩的水坑
If {P} were a tool|如果{P}是一件工具，会是？|锤子|卷尺|万能胶带|永远找不到的那件
If {P} were a road sign|如果{P}是一块路牌，会是？|全速前进|慢点开，看看风景|观光路线|小心落石
If {P} were a reindeer on Santa's team|如果{P}是圣诞老人的驯鹿，会在哪儿？|最前面，领头|中间，忙着聊天|最后面，稳稳地跑|吵着要停车上厕所
If {P} were a balloon|如果{P}是一个气球，会是？|大大的红气球|搞笑的动物气球|灌满水的水球|已经快飘到云里的那个
If {P} were a book on the shelf|如果{P}是书架上的一本书，会是？|惊险刺激的冒险小说|笑话大全|沾满油渍的菜谱|从头讲到尾的百科全书
If {P} were a board game piece|如果{P}是桌游里的棋子，会是？|赛车|高礼帽|小狗|掉到沙发底下的那个
If {P} were a phone notification|如果{P}是一条手机提醒，会是？|欢快的“叮”|礼貌的震动|响亮的警报|电量不足提醒
If {P} were a channel on TV|如果{P}是一个电视频道，会是？|美食频道|全天体育频道|自然纪录片频道|全天动画频道
If {P} were a kind of party|如果{P}是一种派对，会是？|后院烧烤|精致下午茶|舞会|睡衣派对
If {P} were a video game character|如果{P}是电子游戏里的角色，会是？|无畏的主角|热心的小跟班|爱给提示的商店老板|一直往墙上撞的那个
If {P} were something growing in the garden|如果{P}是菜园里长的东西，会是？|高高的向日葵|甜甜的草莓|带刺的仙人掌|快占领整个园子的西葫芦
If {P} were something in a backpack|如果{P}是书包里的东西，会是？|可靠的水杯|偷藏的糖|急救包|来历不明的碎渣
If {P} were a crayon color|如果{P}是一支蜡笔，会是什么颜色？|阳光黄|宁静天蓝|消防车红|最高调的闪粉色
If {P} were a kitchen smell|如果{P}是厨房里的一种味道，会是？|新鲜面包|肉桂卷|滋滋响的蒜香|有点糊的爆米花
If {P} were a snack food|如果{P}是一种零食，会是？|脆脆的椒盐卷饼|又软又热的曲奇|一包辣薯片|号称健康的胡萝卜
If {P} were a room in a house|如果{P}是家里的一个房间，会是？|暖和的厨房|舒服的客厅|热闹的游戏室|神秘的阁楼
If {P} were a kind of boat|如果{P}是一种船，会是？|飞快的摩托艇|悠闲的独木舟|海盗船|巨型充气鸭子
If {P} were a sea creature|如果{P}是一种海洋生物，会是？|爱玩的海豚|慢悠悠的智慧海龟|害羞的寄居蟹|同时干8件事的章鱼
If {P} were a month of the year|如果{P}是一个月份，会是？|温馨的12月|清新的4月|火辣的7月|阴森森的10月
If {P} were a jeepney decoration|如果{P}是菲律宾吉普尼花车上的装饰，会是？|车头闪亮的小马|写满全家名字的牌子|车里的彩灯|能放一整首歌的喇叭
If {P} were a merienda|如果{P}是一种菲律宾下午点心，会是？|炸香蕉卷，外脆里甜|炒米粉，长长的，适合分享|巧克力粥配咸鱼干，出人意料|椰奶甜汤，热乎乎，啥都有
If {P} were something sold at a sari-sari store|如果{P}是小卖部里卖的东西，会是？|一包三合一咖啡|当零钱找给你的糖|冰块，随时能开派对|蚊香，低调但有用
If {P} were a Filipino fruit|如果{P}是一种热带水果，会是？|芒果，人见人爱|榴莲，让人难忘|小青柠，个小劲儿大|红毛丹，发型狂野心里甜
If {P} were an umbrella|如果{P}是一把伞，会是？|超大，谁都能躲进来|很小，但永远在包里|风一吹就翻过去|总被落在公交车上的那把`;
module.exports = Object.fromEntries(
  lines
    .split('\n')
    .map(l => l.split('|'))
    .map(([en, q, ...opts]) => [en, { q, opts }])
);
