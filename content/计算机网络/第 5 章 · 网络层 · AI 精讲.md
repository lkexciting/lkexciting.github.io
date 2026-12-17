---
title: 第 5 章 · 网络层 · AI 精讲
tags:
  - 计算机网络
  - NetworkLayer
  - 路由
  - 计算
aliases:
  - 计算机网络/第-5-章-·-网络层
  - 计算机网络/Chapter5
---

# 第 5 章 · 网络层 · AI 精讲

> 中文用于讲清原理和推导，English用于专业术语、字段和答题表达。例题给出完整条件、方法和答案，图示与解释放在一起。

## 1. Network Layer Services：从主机到主机

Data Link Layer 把 frame 送过一条链路；Network Layer 把 packet/datagram 从源主机送到目的主机，途中可以经过多个 router。网络层要屏蔽底层设备和拓扑差异，向 Transport Layer 提供统一的网络寻址与交付服务。

### 1.1 Store-and-forward Packet Switching（存储转发）

路由器接收分组、缓存、检查必要信息，查 forwarding table，排队并从下一条链路发送。存储转发需要先收到完整分组；cut-through 类机制不能无条件套用同一时延公式。

一个长度为 $L$ bit 的分组，经过 $h$ 条速率均为 $R$ 的链路，不计排队/处理时：

$$T=h\frac LR+\sum_{i=1}^{h}d_{prop,i}$$

连续发送 $k$ 个等长分组且链路等速，可流水线传送：

$$T=(h+k-1)\frac LR+\sum_i d_{prop,i}$$

例：3 条 10 Mbps 链路、每条传播 1 ms、4 个 1000 B 分组。每帧发送 $0.8$ ms，总时间 $(3+4-1)0.8+3=7.8$ ms。不要算成 $4\times3\times0.8+3$，因为后续分组可以跟在第一包后面流水线前进。

### 1.2 Datagram vs. Virtual Circuit（数据报与虚电路）

| 维度 | Datagram subnet | Virtual-circuit subnet |
|---|---|---|
| 建立连接 | 无预先 setup | 先建立路径并分配标识 |
| 包中寻址 | 通常含完整目的地址 | 使用本链路/接口上的 VC identifier |
| 路由器状态 | 目的前缀转发表 | 还保存每个 VC 的映射 |
| 路径 | 各包可独立选择 | 同一 VC 通常沿已建路径 |
| 故障 | 收敛后可改走其他路径 | 经过故障点的 VC 可能需要重建 |
| 资源预留 | 可另行实现 | 建连时较便于结合预留 |

虚电路标识不是全球唯一：转发规则常为 `(incoming interface, incoming VC) → (outgoing interface, outgoing VC)`。两个入口都收到 VC=1 时仍可区分，出口也可以改成不同编号。

![Virtual-circuit labels and forwarding tables](计算机网络/pictures/Chapter5/virtual-circuit.png)

面向连接网络层服务不等于 TCP；TCP 也能建立在无连接 IP 上。适合可靠有序传输的应用例为文件传输、数据库会话；可偏向无连接传送的例为单次名称查询、允许应用自行处理丢失的实时语音。应用所需语义与底层实现要分开讨论。

## 2. Routing vs. Forwarding（选路与转发）

**Forwarding** 是局部数据平面动作：本包从哪一个口出去？**Routing** 是控制平面计算：怎样生成和更新这些转发表？

好的路由算法需要 correctness、simplicity、robustness、stability、fairness、efficiency。最大化总吞吐量可能牺牲某条长路径流，所以 efficiency 和 fairness 不总能同时最大化。

Internet设计还强调：确保实际可工作、保持简单、明确取舍、模块化、接受异构、避免不必要的静态参数、兼顾可演进性、发送时严格遵守格式、考虑扩展性，以及平衡性能和成本。“接收宽容”是历史兼容性思想，不表示可以跳过安全验证或接受歧义报文。

Static / nonadaptive routing 预先计算；dynamic / adaptive routing 根据拓扑或流量变化更新。比较算法时看信息来自哪里、何时更新、采用什么 metric。Metric 可以是 hop count、delay、cost 或由带宽等推导的权重，最少跳数不一定最快。

### 2.1 Optimality Principle 与 Sink Tree

若最优路径 I→K 经过 J，则路径中 J→K 的子路径也应最优；否则把它换成更好的 J→K，原路径就不是最优。

为每个目的选定一致的下一跳后，所有源到该目的的最优路径可构成以目的为根的 sink tree（汇集树）。存在等价路径时要说明选择/平局处理；全部等长路径的并集不一定本身是一棵树。

## 3. Dijkstra’s Algorithm：最短路径怎样一步步算？

条件：链路权重非负。为每点保存 `distance, predecessor`；已确定集合为 $N'$。

1. 源点距离为 0，其余为 $\infty$。
2. 选未确定点中暂定距离最小的点 $u$，将其 permanent。
3. 对邻居 $v$ 做 relaxation：$D(v)\leftarrow\min[D(v),D(u)+c(u,v)]$。
4. 只有找到更短路径才改 predecessor，重复至全部可达点确定。
5. 从目的沿 predecessor 回溯，再逆序写出路径。

![Weighted network for Dijkstra](计算机网络/pictures/Chapter5/dijkstra-topology.png)

图中的边权：AB=2、AG=6、BE=2、BC=7、EG=1、EF=2、FC=3、FH=2、GH=4、CD=3、HD=2。

从 A 到 D：

| 确定点 | B | E | G | F | H | C | D |
|---|---|---|---|---|---|---|---|
| A | 2,A | ∞ | 6,A | ∞ | ∞ | ∞ | ∞ |
| B | 2,A | 4,B | 6,A | ∞ | ∞ | 9,B | ∞ |
| E | 2,A | 4,B | 5,E | 6,E | ∞ | 9,B | ∞ |
| G | 2,A | 4,B | 5,E | 6,E | 9,G | 9,B | ∞ |
| F | 2,A | 4,B | 5,E | 6,E | 8,F | 9,B | ∞ |
| H | 2,A | 4,B | 5,E | 6,E | 8,F | 9,B | 10,H |
| C | 2,A | 4,B | 5,E | 6,E | 8,F | 9,B | 10,H |

最后 D 距离 10，回溯 D←H←F←E←B←A，因此 A→B→E→F→H→D，总 cost=$2+2+2+2+2=10$。

<strong>画图要求：</strong>边上写 cost，节点旁写 `(distance, predecessor)`；每轮只把最小暂定标签变成永久标签。不要把“刚更新的所有邻居”一次全部确定。

> Exam answer: Repeatedly select the unsettled node with the smallest tentative distance, and relax its outgoing edges.

## 4. Distance Vector（DV）：只听邻居给出的距离

每台路由器维护各目的的当前估计和下一跳，向直接邻居交换 distance vector。Bellman–Ford 更新式：

$$D_x(y)=\min_{v\in N(x)}\{c(x,v)+D_v(y)\},\qquad D_x(x)=0$$

要区分 $c(x,v)$ 是自己直连邻居的链路 cost，$D_v(y)$ 是邻居声称的后续距离。

### 4.1 完整 DV 计算例

向量顺序 A、B、C、D、E、F；C 的邻居报告：

- B：$(5,0,8,12,6,2)$，C–B cost=6。
- D：$(16,12,6,0,9,10)$，C–D cost=3。
- E：$(7,6,3,9,0,4)$，C–E cost=5。

先给每个向量整列加本地链路 cost，再按目的逐行选最小值：

| Destination | Via B | Via D | Via E | C 的新 cost / Next hop |
|---|---|---|---|---|
| A | 11 | 19 | 12 | 11 / B |
| B | 6 | 15 | 11 | 6 / B |
| C | 14 | 9 | 8 | **0 / 本地** |
| D | 18 | 3 | 14 | 3 / D |
| E | 12 | 12 | 5 | 5 / E |
| F | 8 | 13 | 9 | 8 / B |

新的 DV 是 $(11,6,0,3,5,8)$。注意到自身距离必须为 0，不能机械选表中候选的 8。

### 4.2 Count-to-infinity（计数到无穷）

好消息沿邻居快速传播；坏消息可能因为相互依赖的旧估计被反复误信。例如 A–B–C，B 原经 A 到目的，A 断后，B 却误以为 C 有独立路径；实际 C 的路径又经过 B，于是 B↔C 循环且距离逐轮变大。

Split horizon 不向所学路由的入口方向重新报告该路由；poisoned reverse 则明确向该邻居报告该目的距离为 $\infty$。它可破坏两节点的相互误信，**不能保证消除三个或更多节点的环路**。

例：目的 X 连接 A，A/B/C 构成三角环。某次异步更新后 A 误信 B、B 误信 C、C 误信 A；每个站只向自己的 next hop 毒化，而另一个邻居仍可收到有限估计，形成三节点互相误导。要画出每一时刻的 next hop 和消息方向，不能只说“三角形必然出错”。

## 5. Link State（LS）：共享拓扑，各自算路

五步：discover neighbors → measure link cost → build link-state packet → flood it → run Dijkstra locally。

LSP 一般包含 sender ID、sequence number、age、neighbors and costs。序号用于识别新旧/重复；age 让失效消息最终消失。重启、序号回绕和错误的大序号都需要协议规则处理。

广播 LAN 可以引入 pseudonode（伪节点），用一台 designated router 表示共享网段，避免把同一 LAN 上所有路由器之间画成大量点对点边。$n$ 台接入设备以星形表示只需约 $n$ 条关联边，而不是约 $n(n-1)/2$ 条两两连接。

用 ECHO 的 RTT/2 估计单程延迟需要近似对称和忽略/扣除处理时间；不能默认它总是精确物理传播时间。

| 比较 | Distance Vector | Link State |
|---|---|---|
| 更新内容 | 到各目的的距离 | 自己的邻接关系及 cost |
| 交换范围 | 邻居 | 在相应范围内泛洪 |
| 本地主要计算 | Bellman–Ford | Dijkstra |
| 知识 | 邻居给出的汇总距离 | 该 LS 范围内的拓扑数据库 |
| 典型问题 | 路由循环、慢收敛 | 数据库不一致、泛洪及计算开销 |
| 例子 | RIP | OSPF、IS-IS |

### 5.1 同一拓扑下写 LSP 和 DV

![Routing exercise topology](计算机网络/pictures/Chapter5/routing-exercise.png)

按 A、B、C、D、E、F 排序，图中 F 与 B、D、E 相邻，cost 分别为 6、7、8。

- F 的 LSP：`F; sequence; age; (B,6),(D,7),(E,8)`。
- F 的初始 DV：$(\infty,6,\infty,7,8,0)$。
- B 初始知道 A=4、C=2、F=6、自己=0，其他为无穷。
- F 收到 B 初始 DV 后，via B 的候选 A=10、C=8；新 DV 为 $(10,6,8,7,8,0)$。

一次收到 B 的向量不等于知道 B 以后才能学到的全网路径。

## 6. Hierarchical Routing 与多种交付模式

### 6.1 Hierarchical Routing（分层路由）

区域内保存细节，对其他区域保留汇总方向。优点是表小、更新量低；代价是失去部分细节，可能走非全局最短路径。

720 台路由器：平铺约 720 项；30 台/region、24 regions 时 $30+23=53$ 项；10 台/region、9 regions/cluster、8 clusters 时 $10+8+7=25$ 项。这里是否包含自身按同一计数约定处理。

理想均匀分层、每层分支数为 $b$、层数 $h$ 时，$b^h=N$，表项数量量级 $hN^{1/h}$，连续近似在 $h\approx\ln N$ 时较小，约 $e\ln N$。它是模型结论，不是所有真实网络的最优部署要求。

### 6.2 Unicast / Broadcast / Multicast / Anycast / Collection

| 模式 | 交付目标 | 方法与特点 |
|---|---|---|
| Unicast | one-to-one | 每包一个目的 |
| Broadcast | one-to-all | 泛洪、生成树、RPF |
| Multicast | one-to-group | 按组成员修剪分发树 |
| Anycast | one-to-one of a group | 交给路由意义上优选的某一实例 |
| Collection | many-to-one | 传感器向 sink 汇集 |

Flooding 向除入口外的出口复制；用 hop counter、`source+sequence` 去重限制复制，也可 selective flooding 只往合理方向发。

<strong>Spanning-tree broadcast：</strong>连通 $n$ 个节点的树只需 $n-1$ 次链路级传输即可覆盖，不含重传。但节点需要知道哪些边属于该广播树，DV 的单个反向 next hop 并不自动给出全部子边。

<strong>Reverse Path Forwarding（RPF）：</strong>收到源 S 的广播，只有当它从“本机发往 S 的正常出口”进入时才接受并向其他口复制；否则丢弃。查的是**源 S 的反向路径**。它可以利用 DV 的下一跳信息，但可能向非树边多发副本，副本在下游被丢，因此传输次数可多于 $n-1$。

![Reverse path forwarding and duplicate rejection](计算机网络/pictures/Chapter5/reverse-path-forwarding.png)

<strong>Multicast pruning：</strong>先画覆盖路径树，再从叶端删除没有组成员的分支；途中有组成员的节点要保留。Source-based tree 为不同源建树；core-based/shared tree 围绕核心/会合点共享树，节省状态但路径未必最短。

![Multicast tree pruning](计算机网络/pictures/Chapter5/multicast-pruning.png)

## 7. Mobile / Ad Hoc / Sensor Network Routing

移动主机希望地址身份和位置分开。传统 Mobile IPv4 模型包含 home agent、foreign agent、care-of address。移动节点向访问网络注册，home agent 将发给原地址的包封装并送往 care-of address，可能形成 triangular routing。foreign agent 是一种模型，不能断言任何移动网络都必须采用它。

AODV（Ad hoc On-demand Distance Vector）按需发现路径：源广播 RREQ，沿路记录回源的 reverse route；目的或具备有效路由的中间站返回 RREP，沿反向路径建立正向路由。请求标识/序号帮助去重和判断新鲜程度，断链需进行维护。

![AODV route discovery and reverse route](计算机网络/pictures/Chapter5/aodv-discovery.png)

WSN 强调 energy、low-power links 和 many-to-one。CTP（Collection Tree Protocol）选择父节点形成汇集树；ETX（Expected Transmission Count）可作为可加路径代价：

$$ETX_{link}\approx\frac1{d_f d_r},\qquad ETX_{path}=\sum ETX_{link}$$

例：两条链路成功概率乘积分别 0.8、0.5，路径 ETX=$1.25+2=3.25$。比较另一条三跳、每跳 ETX=1.05 的路，总代价 3.15，虽然跳数更多却可能更省重传。RPL 面向 IPv6 low-power and lossy networks，和 CTP 共享汇集、链路质量等设计思想，但不是简单将 CTP 改名。

## 8. Internetworking、Tunneling 与 MTU

异构网络会在 addressing、packet size、ordering、QoS、reliability、security、timeout 等方面不同。路由器去掉入链路帧，处理网络层包，再装入下一链路自己的 frame：**二层头逐跳更换，普通未做 NAT 的 IP 源/目的保持端到端语义**，TTL 等可变字段会变化。

Tunneling（隧道）将原包当作外层协议载荷：`Outer header | Original packet`。外层地址是隧道端点，内层地址是原通信端点；隧道本身不意味着加密。额外头会占用 MTU，可能导致内层可用 MTU 变小。

MTU（Maximum Transmission Unit）是该链路能装下的最大网络层包长度，通常不包含链路层首尾。透明分片在离开某一网络时重组；非透明分片允许分片继续跨网，由最终目的重组。IPv4 常见后者。

![Transparent and nontransparent fragmentation](计算机网络/pictures/Chapter5/fragmentation-strategies.png)

Path MTU Discovery 试图找路径中最小 MTU，使源端发送适当大小包；IPv4 DF 禁止分片时过大的包会被丢弃并可能产生 ICMP，IPv6 中间路由器不执行 IPv4 式分片。

## 9. Software-Defined Networking（SDN）

传统控制平面分布在每台路由器；SDN 将 network-wide 控制逻辑与高速数据平面分开。**Logically centralized 不等于 physically one server**：控制器可用分布式系统提高可用性与扩展性。

![SDN architecture and APIs](计算机网络/pictures/Chapter5/sdn-architecture.png)

- Data-plane switches：执行 flow table，快速 match + action。
- SDN controller / network OS：维护 topology、link state、host info、statistics，协调安装规则。
- Network-control applications：routing、access control、load balancing 等。
- Northbound API：应用对控制器；southbound API/protocol：控制器对交换设备，OpenFlow 是例子。

Flow table 由 match fields、priority、actions、counters 等组成。Match 可涉及 ingress port、MAC、EtherType、VLAN、IP、TCP/UDP port；action 可以 forward、drop、modify、送控制器。

| Priority | Match | Action |
|---|---|---|
| 100 | IPv4, TCP, destination port=22 | drop |
| 50 | destination IP=51.6.0.8 | output 6 |
| 0 | 其他 | 按给定 table-miss 规则处理 |

一个发往 51.6.0.8:22 的 TCP 包同时匹配前两条，应按优先级选择 drop，不能按 IP longest prefix 自动覆盖。OpenFlow 是通用规则表，不等同于普通 CIDR 表。

链路故障闭环：switch reports port status → controller updates state → routing app recomputes → generate flow rules → install into affected switches。规则更新也可能短暂不一致，需要设计更新顺序。

## 10. IPv4 Header：字段长度就是计算依据

![IPv4 datagram header](计算机网络/pictures/Chapter5/ipv4-header.png)

| Field | 位数 | 含义与计算 |
|---|---|---|
| Version | 4 | IPv4 值为 4 |
| IHL | 4 | 以 32-bit word 为单位，首部 $4IHL$ B，20–60 B |
| DS field | 8 | DSCP 6 bit + ECN 2 bit |
| Total Length | 16 | 首部+数据，最大 65535 B |
| Identification | 16 | 关联同一原数据报的分片 |
| Flags | 3 | 保留位、DF、MF |
| Fragment Offset | 13 | 以 8 B 为单位，基于原始数据部分 |
| TTL | 8 | 逐跳减少，限制循环寿命 |
| Protocol | 8 | 如 ICMP=1、TCP=6、UDP=17 |
| Header Checksum | 16 | 只覆盖 IPv4 首部 |
| Source / Destination | 各32 | IPv4 源/目的地址 |
| Options + Padding | 可变 | 满足 4 B 对齐 |

Options 的历史例包括 security、strict/loose source routing、record route、timestamp。了解格式和目的即可，不要把它们视为每条互联网路径都会接受的功能。

首字节 `0x45`：高半字节 4→IPv4；低半字节 5→20 B 首部。`Total Length=0x0038=56`，则 IP 数据=36 B。若 TCP Data Offset=5，TCP 首部20 B，应用数据=$56-20-20=16$ B。

### 10.1 Fragmentation：先扣首部，再按 8 对齐

设原 IP 总长 $L$，首部 $H$，出接口 MTU=$M$；普通等首部且无选项的教学模型下：

$$D=L-H,\quad F=8\left\lfloor\frac{M-H}{8}\right\rfloor,\quad n=\left\lceil\frac DF\right\rceil$$

非末片数据长须为 8 的倍数；片偏移是该片数据起点相对原数据的 byte offset 再除 8。各片都有自己的 IP header，Identification 相同。MF=1 表示原报文后面还有数据；原末片才是 0。

例：总长1500 B、首部20 B、MTU800 B。

1. 数据 $1480$ B。
2. 最大非末片数据 $8\lfloor780/8\rfloor=776$ B。
3. 第二片剩余 $1480-776=704$ B。

| Fragment | Data length | Total length | Offset | MF |
|---|---|---|---|---|
| 1 | 776 | 796 | 0 | 1 |
| 2 | 704 | 724 | 97 | 0 |

不能让首片数据=780 B，因为它不是8的倍数。重新分片时 offset 仍相对**原始数据报**，不是相对这次被拆开的那片；若被拆的是原非末片，其最后一个子片 MF 仍为1。

> Exam answer: The fragment offset is measured in units of eight bytes and excludes the IP header.

## 11. IPv4 Addressing：Subnetting、VLSM、CIDR

### 11.1 一个 /p 前缀怎么算？

IPv4 共32 bit，$p$ 为 network prefix 长，host bits=$32-p$。地址块大小 $2^{32-p}$；普通广播子网可分配主机数通常为 $2^{32-p}-2$。/31 点对点、/32 单地址等有特殊用途，不机械减2。

Network address = IP AND mask；Broadcast address = Network OR 反掩码。

例：192.168.10.77/26。mask=255.255.255.192，块跨度64，77落入64–127：network=192.168.10.64，broadcast=.127，普通主机=.65–.126，共62个。

<strong>二进制画法：</strong>最后一字节 `01001101`，/26保留前2bit=`01`，主机位6bit。全置0得 `01000000=64`，全置1得 `01111111=127`。

### 11.2 Equal-size Subnets 与带路由接口的主机计数

![Subnetting and fragmentation exercise](计算机网络/pictures/Chapter5/subnet-exercise.png)

192.168.1.0/24 等分两网，需要多借1 bit→/25。

- 销售部：192.168.1.0/25，广播192.168.1.127。
- 技术部：192.168.1.128/25，主机129–254，广播255。
- 技术部已用129–208，共 $208-129+1=80$ 台；路由接口254还占1个。
- 可再接普通主机=$126-80-1=45$ 台，不是46台。

发送1500 B IP包经过MTU800接口的分片结果就是上一节的796/724 B、offset 0/97。

### 11.3 VLSM：先向上取2的幂，再检查起点对齐

起点202.101.0.0，依次申请1024、2000、2000、4096、512个地址。题目这里说 addresses 而非 usable hosts，块大小分别1024、2048、2048、4096、512。

| Organization | Block | 起始地址/前缀 | 覆盖范围 |
|---|---|---|---|
| A | 1024 | 202.101.0.0/22 | 第三字节0–3 |
| B | 2048 | 202.101.8.0/21 | 8–15 |
| C | 2048 | 202.101.16.0/21 | 16–23 |
| D | 4096 | 202.101.32.0/20 | 32–47 |
| E | 512 | 202.101.4.0/23 | 4–5 |

这里采用“按申请顺序，每次找最低地址处能容纳且正确对齐的空闲块”，所以 E 可回填前面留下的空洞。如果题目要求只向高地址顺序推进、不回填，E可取202.101.48.0/23；应写明分配规则。B不能从.4起分/21，因为/21的第三字节起点必须是8的倍数。

若2000表示“2000个可用主机地址”，应检验 $2^h-2\ge2000$；若1024表示“1024个可用主机”，/22只有1022个可用，必须改用更大的块。

### 11.4 CIDR Aggregation（前缀聚合）

聚合要同时满足：连续、数量为2的幂、边界对齐、转发策略兼容。四个/21：57.6.96.0、104.0、112.0、120.0，覆盖96–127，共32个第三字节值，因此聚合为 **57.6.96.0/19**。

二进制：96=`01100000`，127=`01111111`，共同前三位`011`，前16位再加3位就是/19。

允许较大聚合条目存在更具体例外。例如 `29.18.0.0/17 → X`，内部 `29.18.60.0/22 → Y`。无需拆掉整个聚合，只需加入更具体/22。/17的准确覆盖范围是29.18.0.0–29.18.127.255；把末端写成128.255会超出这个块。

### 11.5 Longest Prefix Match（最长前缀匹配）

| Prefix | Next hop |
|---|---|
| 135.46.56.0/22 | Interface 0 |
| 135.46.60.0/22 | Interface 1 |
| 192.53.40.0/23 | Router 1 |
| 0.0.0.0/0 | Router 2 |

/22跨度4：第一条56–59，第二条60–63；/23跨度2：40–41。

- 135.46.63.10→Interface1。
- 135.46.57.14→Interface0。
- 135.46.52.2→Router2。
- 192.53.40.7→Router1。
- 192.53.56.7→Router2。

<strong>先列所有匹配，再选/p最大的。</strong>默认路由不是“本地没有网络接口就随便选”，而是长度为0的兜底前缀。

### 11.6 Classful and Special Addresses

历史 A/B/C 默认前缀分别/8、/16、/24，首位模式0、10、110；D类1110用于组播，E类1111为保留用途。现代CIDR转发不按首字节自动套类默认掩码。

常见特殊范围：0.0.0.0 用于未指定地址语境；255.255.255.255为受限广播；127.0.0.0/8为loopback；主机位全0为网络号、全1为该普通子网定向广播。192.168.1.255是不是广播需要知道mask，不是所有末字节255都一定是广播。

Private ranges：10.0.0.0/8、172.16.0.0/12、192.168.0.0/16；块内地址数量分别 $2^{24}$、$2^{20}$、$2^{16}$，这不是扣除各子网保留地址后的可用主机数。

## 12. NAT / NAPT：地址和端口的双向改写

例如内网10.0.0.1:5544访问外部服务器，NAT映射为198.60.42.12:3344。去程改source，回程按映射改destination；相关IPv4及TCP/UDP checksum需相应调整。

| LAN endpoint | Public endpoint | Remote endpoint |
|---|---|---|
| 10.0.0.1:5544 | 198.60.42.12:3344 | 210.32.32.32:4433 |

端口共享通常称NAPT/PAT。它减少公网地址需求，却带来状态依赖、端到端可达性破坏、内嵌地址应用处理、端口资源约束与故障状态丢失。16bit端口空间并不能直接推导“最多65536台主机”：映射还依赖协议、远端、保留端口和实现策略。

NAT traversal可用静态port forwarding、特定打洞方案或relay。Relay方案是内网端先连中继，外部端也连中继，由它转发；并非外部直接路由到10.x私网地址。

## 13. IPv6：格式与写法

IPv6地址128bit、固定首部40B、无IPv4式首部校验和。主要字段：Version4、Traffic Class8、Flow Label20、Payload Length16、Next Header8、Hop Limit8、Source/Destination各128bit。

![IPv6 fixed header](计算机网络/pictures/Chapter5/ipv6-header.png)

Payload Length不含固定40B首部，但含后续extension headers。Next Header可指向下一个扩展首部，也可指向TCP/UDP等上层。Hop Limit类似TTL。地址变长和可扩展首部不意味着默认自动加密。

Extension headers包括Hop-by-Hop Options、Destination Options、Routing、Fragment、Authentication Header、ESP等。Jumbogram使用特定Hop-by-Hop选项表示大于65535B的payload，属于特殊格式，不能把普通16位Payload Length直接写成大数。

### 13.1 IPv6 Compression 逐步做

完整地址8组，每组16bit，用4位十六进制表示：

`1A22:120D:0000:0000:72A2:0000:0000:00C0`

1. 每组去前导0：`1A22:120D:0:0:72A2:0:0:C0`。
2. 选择一段连续全零组压缩：`1A22:120D::72A2:0:0:C0`。
3. 一条地址最多一个`::`，否则缺失组数不明确。

因此`1A22:120D::72A2::00C0`非法。`::`补回几组0？用8减去显式写出的组数。混合IPv4点分格式也要算进完整128bit结构，不能理解为任意IPv4前加`::`就是现代通用IPv6映射规则。

IPv6不使用ARP；在链路上通过ICMPv6 Neighbor Discovery实现邻居发现/链路地址解析等功能。它不仅是把ARP字段加长，报文机制、组播使用与路由器发现也不同。

## 14. ICMP、ARP、DHCP 与跨网发送

**ICMP**报告处理异常并支持诊断，如Destination Unreachable、Time Exceeded、Echo Request/Reply、Redirect、Parameter Problem。ICMP不保证所有错误都有响应，也不是用来承载TCP应用数据的协议。

Traceroute逐步增加TTL，让中间路由器返回Time Exceeded；最终响应方式依探测使用UDP/ICMP/TCP而异。TTL差只能在知道起始TTL时精确推出经过的路由器数。

**ARP**：IPv4 next-hop IP→MAC，广播Request，拥有目标IPv4的站通常单播Reply。ARP只在本地链路解析下一跳，跨网不会广播询问远端主机MAC。

主机A发送给远端B的完整顺序：DNS得到B的IP→按mask和路由表判断B不在本地→选择gateway IP→ARP得到gateway MAC→以太网DA=网关MAC、IP DA=B→路由器换二层头后继续转发。

**DHCP**：动态获取地址、mask、router、DNS、lease等配置，常见DORA：Discover→Offer→Request→ACK。IPv4 DHCP使用UDP client68/server67；跨广播域可由DHCP relay协助。它不是简单的“MAC查IP字典”，还包含租期和配置协商。RARP、BOOTP是相关历史前身。

## 15. OSPF、RIP、BGP、MPLS 与组播

| Protocol | 范围 | 核心机制 | 传送方式/指标 |
|---|---|---|---|
| RIP | Intra-AS | Distance vector | UDP，hop count，15为最大可达跳数、16不可达 |
| OSPF | Intra-AS | Link state + Dijkstra | 直接封装IP，cost，支持area |
| BGP | Inter-AS为主 | Path vector + policy | TCP，AS-PATH等属性 |

OSPF的Hello发现邻居，Database Description描述数据库摘要，Link State Request请求缺失信息，Link State Update携带更新，Link State Acknowledgment确认。Area0是backbone；ABR连接区域，ASBR引入外部路由。详细拓扑主要在area范围内，不能把所有LSA一概说成全AS无差别泛洪。等价多路径、认证、分层是重要特征；历史TOS/MOSPF机制需与常规基本OSPF分开理解。

![OSPF areas and backbone](计算机网络/pictures/Chapter5/ospf-areas.png)

BGP通告prefix、AS-PATH、NEXT-HOP等；看到AS-PATH含自身AS可拒绝以避免AS级循环。常见教学优先顺序是local preference→较短AS-PATH→到NEXT-HOP的内部cost（hot potato）→其他规则。<strong>Policy可优先于最短路。</strong>完整实现还有其他属性，不能把三条简表当全部标准选择流程。

客户/提供商和peering关系影响export policy；peering不具有任意传递性。两个对等AS互通不代表其中一方愿意免费替另一方中转到所有第三方。

MPLS在网络中使用短label按FEC（Forwarding Equivalence Class）转发，可push/swap/pop label；标签具有局部意义，位于链路层与网络层之间的封装位置常被称为“layer2.5”。LSP不等于独占电路，也不自动保证带宽。

IPv4 multicast用224.0.0.0/4；IGMP管理本地链路主机组成员关系，组播路由负责跨路由器分发。224.0.0.1=本链路所有主机，.2=所有路由器，.5=OSPF路由器，.6=OSPF指定路由器相关组；224.0.0.251是mDNS组，不是“所有DNS服务器”。

## 16. Congestion Control：网络过载怎样处理？

Flow control保护receiver；congestion control保护network。出口拥塞、CPU瓶颈、缓冲不足、突发到达等都可导致排队/丢包；仅增加buffer可能增大延迟，并不提高出口容量。

可从不同时间尺度处理：network provisioning（扩容）、traffic-aware routing（绕开拥塞）、admission control（拒绝新流）、traffic throttling（反馈降速）、load shedding（丢弃）。基于负载的路由若反应过激也会造成流量来回震荡。

- Warning/ECN marking：路由器对具备ECN能力的包标记拥塞，由接收方反馈源端。
- Choke packet：直接通知源降速；长RTT使反应慢。
- Hop-by-hop choke：让沿途节点也施加抑制，反应更靠近拥塞点。
- Load shedding：超载时按策略丢包；实时数据可优先丢过时包，可靠文件传输可能有不同策略。
- RED（Random Early Detection）：基于平均队列在buffer全满前概率丢弃/标记，减少长期积压与全局同步；不是一定“从队列随机挑一包”这种唯一实现。

## 17. Quality of Service（QoS）：流量整形与调度

四维：reliability、delay、jitter、bandwidth。文件传输更重可靠性，语音/视频会议更重低延迟与低抖动。低抖动不等于零传播时延。

### 17.1 Leaky Bucket vs. Token Bucket

Leaky bucket把到达流缓存后按受控速率发出，平滑突发；空间满时需要丢弃或拒绝。Token bucket以速率$r$生成token、最多存$B$，允许闲时积累后突发。

任意长度为$t$的区间，令牌桶限制可发送量：

$$A(t)\le B+rt$$

若物理峰值率为$P>r$，初始桶满，可持续峰值时间：

$$Pt\le B+rt\Rightarrow t_{burst}\le\frac{B}{P-r}$$

例：$r=25$ MB/s、$B=9.6$ MB、$P=125$ MB/s，峰值可维持$9.6/100=0.096$s=96ms。注意MB和MiB不是同一计数；给出9600KB时要按题目十进制/二进制约定统一换算。

每5μs一个token，每token允许48B有效数据：

$$R=\frac{48\times8}{5\times10^{-6}}=76.8\text{ Mbps}$$

这是长期可持续有效数据率；若还有首部，线路总比特率需更大。桶容量决定短期突发，不改变长期$r$。

### 17.2 Fair Queueing / Weighted Fair Queueing

每流轮流发一个包的round-robin，对packet数公平却未必对byte公平，长包流得到更多带宽。FQ用虚拟完成标签近似按bit公平。

教学简化式：

$$F_{i,k}=\max(A_{i,k},F_{i,k-1})+L_{i,k}/w_i$$

同一流的上一包标签限制其先后；调度在可选队首中优先选最小标签。严格WFQ应把arrival时刻映射到system virtual time $V(a)$，不能把真实秒直接与byte相加；上式成立于已归一化的虚拟时间模型。

例：两流A/B权重1/2，均在虚拟时刻0到达两包，每包1000。A标签1000、2000；B标签500、1000。先B1，再A1/B2（相等需声明tie-break），最后A2。不能让A2越过本流A1。

![Weighted fair queueing and finish tags](计算机网络/pictures/Chapter5/wfq-scheduling.png)

预留资源包括bandwidth、buffer、CPU；admission control应确认每条路径约束，而非只看源端端口。IntServ/RSVP按流维护预留状态，DiffServ按class分类标记与逐跳行为，扩展性更好。EF（Expedited Forwarding）通过限制负载与优先服务获得低时延行为；AF（Assured Forwarding）按类和丢弃优先级区分。

“EF包一定比每个普通包更快”不成立：普通包可能恰遇空闲路径，EF包可能仍在等待不可抢占的在发包；保证需说明流量契约和调度条件。

## 18. Packet Capture 综合题：按字节定位，不凭印象

![IPv4 and TCP packet bytes](计算机网络/pictures/Chapter5/packet-capture-data.png)

读取顺序：Version/IHL→Total Length→Flags/Offset→TTL/Protocol→源/目的IP→TCP ports/Seq/Ack/Data Offset。所有多字节整数按network byte order（big-endian）。

1. 第二个报文的TTL字段`31`是十六进制，十进制49。
2. 第6包在服务器侧TTL=`40`=64；对应第5包在A侧TTL=49。题设为同一包沿途比较且初始捕获点明确，因此中间减少15次，即经过15个路由器转发。
3. 前四包中第2包源IP为`A0 08 00 50`=160.8.0.80，是服务器发给A的，不是A发出。
4. 第3包IP长度`0x28`=40 B，低于普通以太网最小payload46B，若无其他封装需填充6B。其他前三/四包中48B、56B的IP包无需此填充。
5. 服务器公网IP=160.8.0.80。
6. 服务器侧看见目的`C0 0A 01 06`=192.10.1.6，因此A后面的NAT对外地址为192.10.1.6；192开头不意味着私网，只有特定范围才是private。
7. 第7包IP总长`0x0600`=1536B，首部20B，数据1516B。MTU800时首片数据776B，次片740B，故总长796/760B，MF=1/0，offset=0/97。原包DF=1；若严格遵守DF，路由器应拒绝分片并返回适当错误。只有题目明确要求分片、等价于允许清除/忽略DF的教学前提下，才能使用上述分片表。答案应同时指出这一条件冲突。

## 19. Exam Checklist（自检与英文表达）

| Question wording | 解题动作 |
|---|---|
| Compute the new distance vector | 各邻居链路cost加向量，再逐目的取min，自身为0 |
| Draw the shortest-path tree | 写Dijkstra迭代表并从predecessor画树 |
| Aggregate these prefixes | 看连续、对齐、共同前缀与下一跳 |
| Determine the outgoing interface | 列匹配前缀，选最长 |
| Fragment the datagram | 扣IP首部、8B对齐、算offset/MF、检查DF |
| Calculate the sustainable rate | token数量/时间×每token允许的数据 |

练习：10.2.3.129/27的network、broadcast、普通主机数？答案：10.2.3.128、10.2.3.159、30。

练习：总长4000B、首部20B、MTU1500B、DF=0如何分片？数据3980B→1480/1480/1020，IP总长1500/1500/1040，offset0/185/370，MF1/1/0。

> Routing computes paths; forwarding applies the selected rule to an individual packet.
>
> A more specific prefix overrides a matching aggregate under longest-prefix matching.
>
> Flow control protects the receiver, whereas congestion control responds to limitations in the network.


---

## Homework 5 — 网络层（作业自答）

> 来源：`Homework 5.pdf` 与 `Homework 5answer.md`，配图见 `pictures/Homework/`。

### H5-1 面向连接与无连接应用

面向连接：FTP/SFTP 文件传输、SSH/Telnet 远程登录、HTTP 网页浏览（按序、可靠、有状态）。无连接：DNS 查询、实时音视频、在线游戏（短报文、容忍丢包、不愿等重传）。

### H5-2 距离向量路由（C 的路由表）

用订正版 Figure 5-12(a)，C 的邻居 B/D/E 代价 6/3/5。邻居向量各加链路代价后逐项取最小：

| 经邻居（代价） | 到 A | 到 B | 到 C | 到 D | 到 E | 到 F |
| --- | --- | --- | --- | --- | --- | --- |
| B（6） | 11 | 6 | 14 | 18 | 12 | 8 |
| D（3） | 19 | 15 | 9 | 3 | 12 | 13 |
| E（5） | 12 | 11 | 8 | 14 | 5 | 9 |

![订正拓扑](计算机网络/pictures/Homework/q2_拓扑.png)

结果：距离向量 $(11,6,0,3,5,8)$，输出线路 $(B,B,—,D,E,B)$。

### H5-3 毒性逆转为何不能防三点环

三节点 A/B/C 成环、N 断链后，A 以为经 B 代价 3，B 经 C，C 经 A。毒性逆转只对“从我这学的邻居”说 ∞，A 仍会对 C 说 3，距离 3/4/5 一直加到 16 才判不可达。

### H5-4 四个 /21 聚合

96/104/112/120 前三位都是 011，公共前缀 $16+3=19$ 位，聚合为 57.6.96.0/19。

### H5-5 新线路例外路由

订正范围 29.18.0.0–29.18.128.255（/17），空出 29.18.60.0/22（1024 地址）。保留 /17，另加一条 /22 指向新线路，靠最长前缀匹配区分。

### H5-6 路由表逐条匹配

| 目的地址 | 匹配 | 动作 |
| --- | --- | --- |
| 135.46.63.10 | 60.0/22 | Interface 1 |
| 135.46.57.14 | 56.0/22 | Interface 0 |
| 135.46.52.2 | 都不匹配 | default → Router 2 |
| 192.53.40.7 | 40.0/23 | Router 1 |
| 192.53.56.7 | 不匹配 | default → Router 2 |

### H5-7 IPv6 中 ARP 的替代

IPv6 用 NDP（邻居发现协议，跑在 ICMPv6 上），靠邻居请求/通告确定链路 MAC 地址，还兼做路由器发现、重复地址检测与邻居不可达检测。概念不变，技术实现变了。

### H5-8 EF 是否保证更短时延

不一定。EF 只是每跳行为（优先调度、少丢包），不给端到端上界；超预留带宽或某跳拥塞照样排队丢包。只有做好监管整形与全网带宽预留才低时延且稳定。

### H5-9 令牌桶长期速率

每 $5\mu s$ 一个令牌 $= 2\times10^5$ 个/秒，每令牌发 48 字节：$2\times10^5\times48 = 9.6$ MB/s $= 76.8$ Mbps。桶大小只影响突发量，不影响长期速率。
