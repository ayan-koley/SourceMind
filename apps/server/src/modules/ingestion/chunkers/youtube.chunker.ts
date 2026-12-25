import { buildSemanticUnits } from "../transcript/build-semantic-units.js";
import { embedSentences } from "../embeddings/embed-sentences.js";
import { buildChunks, calculateAdjacentSimilarities, calculateBoundaryThreshold, type Chunk} from '../chunking/index.js';

interface VideoChunk extends Chunk {}

async function semanticTimestampChunker(
  segments: string
): Promise<VideoChunk[]> {

  // 1. Convert transcript segments into sentence-level units with timestamps.
  const units = buildSemanticUnits(segments);

  // 2. Generate embeddings for each unit.
  const embeddings = await embedSentences(
    units.map(unit => unit.text)
  );

  // 3. Calculate adjacent cosine similarities.
  const similarities: number[] = calculateAdjacentSimilarities(embeddings)

  // 4. Determine adaptive threshold.
  const threshold = calculateBoundaryThreshold(
    similarities
  );

  // 5. Assemble semantically coherent chunks.
  const chunks = buildChunks({
    units,
    similarities,
    threshold,
    maxTokens: 600,
    targetTokens: 400
  });

  // 6. Return timestamp-preserving chunks.
  return chunks;
}


const vttFile = `
WEBVTT

00:00:00.240 --> 00:00:03.510
DSA and lead code are dead and this is

00:00:03.520 --> 00:00:05.670
not what I am saying. So an engineering

00:00:05.680 --> 00:00:07.349
manager at Enthropic said that they have

00:00:07.359 --> 00:00:09.910
stopped taking coding rounds for people

00:00:09.920 --> 00:00:11.669
who they are hiring and the reason

00:00:11.679 --> 00:00:14.310
behind it is that people are not writing

00:00:14.320 --> 00:00:16.710
code in the companies right now. All the

00:00:16.720 --> 00:00:18.390
code that you see, all the things that

00:00:18.400 --> 00:00:19.830
are happening around you are [music]

00:00:19.840 --> 00:00:23.750
done using AI and

00:00:23.760 --> 00:00:27.349
if you see around you same companies

00:00:27.359 --> 00:00:29.269
whether it's Google, Amazon, Microsoft,

00:00:29.279 --> 00:00:32.229
Adobe, Salesforce, Flipkarts, Figgy,

00:00:32.239 --> 00:00:34.310
everywhere around you, people [music]

00:00:34.320 --> 00:00:36.790
have stopped like technically stopped

00:00:36.800 --> 00:00:38.709
writing code. I've talked to a lot of my

00:00:38.719 --> 00:00:41.030
friends who are working at startups and

00:00:41.040 --> 00:00:43.350
who are also working at big tech. One of

00:00:43.360 --> 00:00:47.430
my friend burns around $3,000 of tokens

00:00:47.440 --> 00:00:49.190
every week and his salary is

00:00:49.200 --> 00:00:51.430
approximately $3,000 a month and he's

00:00:51.440 --> 00:00:53.910
burning almost four times of that in a

00:00:53.920 --> 00:00:56.150
month. And as the work is evolving, the

00:00:56.160 --> 00:00:58.790
interview process has also evolved. This

00:00:58.800 --> 00:01:01.110
year, Google Meta actually came out and

00:01:01.120 --> 00:01:03.349
said now they have at least one round

00:01:03.359 --> 00:01:05.990
where they are giving the candidates AI

00:01:06.000 --> 00:01:09.030
to understand how they review or use AI.

00:01:09.040 --> 00:01:11.830
How do they go through unknown changes

00:01:11.840 --> 00:01:14.230
in the code and deliver it? So the

00:01:14.240 --> 00:01:16.149
overall coding market has changed.

00:01:16.159 --> 00:01:19.030
Earlier at this time of the year I

00:01:19.040 --> 00:01:20.390
always used to make [music] a video

00:01:20.400 --> 00:01:22.230
around how you should do lead code in

00:01:22.240 --> 00:01:25.749
2027 or 2025 or 2026. [music]

00:01:25.759 --> 00:01:27.510
But this year I decided whether we

00:01:27.520 --> 00:01:29.510
should even make a video on lead code.

00:01:29.520 --> 00:01:31.990
And why I'm saying this because I did a

00:01:32.000 --> 00:01:33.590
lot of research in the past [music] few

00:01:33.600 --> 00:01:35.190
week. I talked to a lot of my friends

00:01:35.200 --> 00:01:37.590
who are giving interviews to understand

00:01:37.600 --> 00:01:39.910
how the whole interview environment has

00:01:39.920 --> 00:01:45.670
changed. Exactly.

00:01:45.680 --> 00:01:47.990
There are no entry-level jobs, but there

00:01:48.000 --> 00:01:49.350
are still people who are earning a lot

00:01:49.360 --> 00:01:51.030
of money. There are still people who are

00:01:51.040 --> 00:01:52.389
getting these jobs. In this video, I'll

00:01:52.399 --> 00:01:54.149
be talking about everything. I'll be

00:01:54.159 --> 00:01:55.990
talking about how the interview process

00:01:56.000 --> 00:01:57.891
has changed, whether you should do lead

00:01:57.901 --> 00:01:59.510
[music] code or not. We'll also be

00:01:59.520 --> 00:02:00.789
talking about what are the three things

00:02:00.799 --> 00:02:04.069
that you should learn in 2027 [music] to

00:02:04.079 --> 00:02:05.830
get a software engineering jobs if you

00:02:05.840 --> 00:02:08.710
want because tech is still paying a lot.

00:02:08.720 --> 00:02:10.229
It's not [music] like companies have

00:02:10.239 --> 00:02:12.070
stopped paying. It's just they have

00:02:12.080 --> 00:02:14.229
started hiring more tasteful [music]

00:02:14.239 --> 00:02:16.949
or very few people. Hi guys, I'm Shan

00:02:16.959 --> 00:02:18.710
Shahara. I used to work at Microsoft. I

00:02:18.720 --> 00:02:20.309
have built one company, sold it [music]

00:02:20.319 --> 00:02:22.470
and now I'm building another company. I

00:02:22.480 --> 00:02:24.790
just like sharing whatever I learn. This

00:02:24.800 --> 00:02:26.229
was something I was researching on

00:02:26.239 --> 00:02:28.021
because I have so many friends and

00:02:28.031 --> 00:02:31.030
[music] so many people who text me to uh

00:02:31.040 --> 00:02:33.261
know what is happening in the industry

00:02:33.271 --> 00:02:35.350
[music] and as I'm in touch with all the

00:02:35.360 --> 00:02:37.750
people I thought let's have this

00:02:37.760 --> 00:02:40.710
discussion let's have this honest talk

00:02:40.720 --> 00:02:44.396
with each other to see how 2027 actually

00:02:44.406 --> 00:02:46.070
[music] looks like. This is what Google

00:02:46.080 --> 00:02:49.350
and Meta are saying by almost starting

00:02:49.360 --> 00:02:51.910
to remove their DSA round. Google was

00:02:51.920 --> 00:02:54.150
the first company which actually started

00:02:54.160 --> 00:02:57.509
taking DSA as their main round. If you

00:02:57.519 --> 00:02:59.350
have ever interviewed for Google or if

00:02:59.360 --> 00:03:01.270
you know the process [music] for L3 and

00:03:01.280 --> 00:03:04.149
L4 like SDG1 and SG2 roles, they did not

00:03:04.159 --> 00:03:05.830
have any system design round. While the

00:03:05.840 --> 00:03:07.990
three coding rounds that they had were

00:03:08.000 --> 00:03:10.309
always DSA rounds and then there was a

00:03:10.319 --> 00:03:12.390
googliness round [music] and even at

00:03:12.400 --> 00:03:14.790
Meta the process was very similar. But

00:03:14.800 --> 00:03:17.589
now in 2026 the process [music] is being

00:03:17.599 --> 00:03:20.550
rewritten because earlier software

00:03:20.560 --> 00:03:22.550
engineers used to write [music] code.

00:03:22.560 --> 00:03:25.750
Now no one is actually writing code.

00:03:25.760 --> 00:03:27.627
Everyone is just verifying it. And

00:03:27.637 --> 00:03:28.149
[music]

00:03:28.159 --> 00:03:30.630
in the future I don't even see whether

00:03:30.640 --> 00:03:32.470
we'll be the ones who will verify it or

00:03:32.480 --> 00:03:34.832
not. The job is changing into an agents

00:03:34.842 --> 00:03:36.229
[music] manager job. One of my friends

00:03:36.239 --> 00:03:39.190
gave interviews for Whoop and Microsoft

00:03:39.200 --> 00:03:42.390
in US. So I asked her key what was the

00:03:42.400 --> 00:03:44.149
exact [music] interview process. There

00:03:44.159 --> 00:03:45.990
is still one DSA round in most of the

00:03:46.000 --> 00:03:47.750
big tech companies and even startups.

00:03:47.760 --> 00:03:49.750
That DSA round is to [music] know

00:03:49.760 --> 00:03:51.750
whether you can solve a hard problem or

00:03:51.760 --> 00:03:53.990
not. After that there are two or three

00:03:54.000 --> 00:03:55.670
rounds depending upon which company you

00:03:55.680 --> 00:03:57.910
are applying to. And all of them are

00:03:57.920 --> 00:04:00.149
around code comprehension. What do you

00:04:00.159 --> 00:04:02.149
mean by code comprehension round? Now in

00:04:02.159 --> 00:04:04.550
these rounds you are given a random

00:04:04.560 --> 00:04:06.470
piece [music] of codebase. You are

00:04:06.480 --> 00:04:08.229
clueless about it. There are a few bugs

00:04:08.239 --> 00:04:10.070
in that codebase. You are given a

00:04:10.080 --> 00:04:12.789
primitive AI LLM to understand the

00:04:12.799 --> 00:04:15.442
codebase and ask it to write the changes

00:04:15.452 --> 00:04:17.749
[music] and then finally you have to

00:04:17.759 --> 00:04:19.590
like complete a certain task. You have

00:04:19.600 --> 00:04:21.990
to make that particular micros service

00:04:22.000 --> 00:04:23.990
or the part of code that you are given

00:04:24.000 --> 00:04:25.922
into a workable code. That is what

00:04:25.932 --> 00:04:27.350
[music] is happening that is code

00:04:27.360 --> 00:04:29.189
comprehension round. The name for all

00:04:29.199 --> 00:04:31.818
that might be different but if you

00:04:31.828 --> 00:04:33.430
[music] like try to understand it

00:04:33.440 --> 00:04:34.950
properly it's basically code

00:04:34.960 --> 00:04:36.870
comprehension. And then companies have

00:04:36.880 --> 00:04:39.270
started [music] doing uh system design

00:04:39.280 --> 00:04:41.350
rounds. When I gave interviews for

00:04:41.360 --> 00:04:45.189
Microsoft back in 2021, uh there were no

00:04:45.199 --> 00:04:47.110
like system design rounds for SG vans

00:04:47.120 --> 00:04:48.070
like entry- level [music]

00:04:48.080 --> 00:04:50.310
engineers. But now there are system

00:04:50.320 --> 00:04:52.150
design rounds for entry- level engineers

00:04:52.160 --> 00:04:54.790
as well because the development process

00:04:54.800 --> 00:04:57.110
now is not like you'll be given some

00:04:57.120 --> 00:04:58.710
requirement and you have to write code.

00:04:58.720 --> 00:05:00.710
The development process now is [music]

00:05:00.720 --> 00:05:02.870
you are given some requirement. You

00:05:02.880 --> 00:05:05.270
write a memo for AI. Then that memo is

00:05:05.280 --> 00:05:07.909
converted into a PRD. You review that

00:05:07.919 --> 00:05:11.129
PRD. Then once the PRD is reviewed, an

00:05:11.139 --> 00:05:12.870
[music] agent breaks it down into

00:05:12.880 --> 00:05:15.110
smaller pieces of code. Sub agents write

00:05:15.120 --> 00:05:17.510
that code. Then there are review agents

00:05:17.520 --> 00:05:19.590
which review the [music] code. After all

00:05:19.600 --> 00:05:22.390
this process, you get the final PR you

00:05:22.400 --> 00:05:24.150
can say and then you have to review

00:05:24.160 --> 00:05:26.070
those PR and finally you have your

00:05:26.080 --> 00:05:28.070
product. [music] What earlier a junior

00:05:28.080 --> 00:05:30.150
software engineer used to do are now

00:05:30.160 --> 00:05:32.790
done using your agents or sub aents. Now

00:05:32.800 --> 00:05:34.710
the problem here is that it's okay that

00:05:34.720 --> 00:05:36.390
there is an AI fluency or a code

00:05:36.400 --> 00:05:38.790
comprehension round but preparing for

00:05:38.800 --> 00:05:40.790
each company is now [music] getting even

00:05:40.800 --> 00:05:42.710
more tough. Earlier there were some set

00:05:42.720 --> 00:05:45.749
of rounds right you knew that either

00:05:45.759 --> 00:05:47.798
you'll get one or two DSA rounds you'll

00:05:47.808 --> 00:05:49.749
[music] get a behavioral round or you'll

00:05:49.759 --> 00:05:52.150
get an LLD round max. HL was very very

00:05:52.160 --> 00:05:54.710
very rare. Now that is not the case.

00:05:54.720 --> 00:05:56.150
Every company has their own process

00:05:56.160 --> 00:05:57.350
because every company is trying to

00:05:57.360 --> 00:06:00.230
figure out what will the next hiring

00:06:00.240 --> 00:06:02.230
look like. Now if you break everything

00:06:02.240 --> 00:06:04.469
down what exactly are companies scoring

00:06:04.479 --> 00:06:05.830
right now? They are scoring [music]

00:06:05.840 --> 00:06:07.670
three things. First is do you actually

00:06:07.680 --> 00:06:09.909
check what AI is doing? The fastest way

00:06:09.919 --> 00:06:13.350
to like [music] fail and AI fluency or

00:06:13.360 --> 00:06:16.070
code comprehension round is just pasting

00:06:16.080 --> 00:06:18.629
the code what AI is giving you without

00:06:18.639 --> 00:06:20.469
even like checking [music] it. Second is

00:06:20.479 --> 00:06:23.029
can you find your way around the code

00:06:23.039 --> 00:06:24.950
that you have never seen in your life?

00:06:24.960 --> 00:06:27.590
Because in the longer run if you see all

00:06:27.600 --> 00:06:29.064
the code that is being written now

00:06:29.074 --> 00:06:31.749
[music] is by AI and if something breaks

00:06:31.759 --> 00:06:33.270
down if you see there have been so many

00:06:33.280 --> 00:06:35.990
outages just around Microsoft in the

00:06:36.000 --> 00:06:37.909
last [music] few months you understand

00:06:37.919 --> 00:06:40.309
that a lot of the code is being written

00:06:40.319 --> 00:06:42.170
and almost no one knows what is being

00:06:42.180 --> 00:06:43.670
[music] written. I was talking to a

00:06:43.680 --> 00:06:45.350
friend at Google and she was telling me

00:06:45.360 --> 00:06:49.029
that everyone is now like an AI agent

00:06:49.039 --> 00:06:50.950
manager like earlier managers didn't

00:06:50.960 --> 00:06:53.189
know what exactly is being written by

00:06:53.199 --> 00:06:54.629
their [music] team they just had the

00:06:54.639 --> 00:06:57.110
overall idea now everyone is like that

00:06:57.120 --> 00:06:58.710
they don't know what is being written

00:06:58.720 --> 00:07:00.469
what is being created they just have the

00:07:00.479 --> 00:07:02.230
overview [music] of what is happening

00:07:02.240 --> 00:07:04.230
and if something breaks down it takes

00:07:04.240 --> 00:07:07.110
time to actually fix it because no one

00:07:07.120 --> 00:07:09.909
now has an idea earlier at least SG2 SG3

00:07:09.919 --> 00:07:11.510
people senior software engineers had the

00:07:11.520 --> 00:07:13.589
idea of the whole system how it is built

00:07:13.599 --> 00:07:16.150
where it might go wrong if it goes wrong

00:07:16.160 --> 00:07:18.189
how you have to go through it even they

00:07:18.199 --> 00:07:20.230
[music] don't know it properly now and

00:07:20.240 --> 00:07:21.909
the third thing that is being judged

00:07:21.919 --> 00:07:23.589
right now is judgment [music] itself

00:07:23.599 --> 00:07:25.670
what to build what to skip and when to

00:07:25.680 --> 00:07:27.830
stop a principal engineer at Google said

00:07:27.840 --> 00:07:29.510
she would rather interview how people

00:07:29.520 --> 00:07:31.430
use coding agents because that [music]

00:07:31.440 --> 00:07:34.230
tells her more about their coding quick

00:07:34.240 --> 00:07:35.749
question if you are someone who is

00:07:35.759 --> 00:07:37.430
experienced have you had any of these

00:07:37.440 --> 00:07:39.830
coding rounds like currently or if you

00:07:39.840 --> 00:07:41.350
have given any interviews do let us know

00:07:41.360 --> 00:07:42.870
in the comment section So [music] that

00:07:42.880 --> 00:07:45.189
people who are preparing for 2027 get to

00:07:45.199 --> 00:07:47.010
know what is actually happening. I

00:07:47.020 --> 00:07:48.710
[music] have like 10 experience which I

00:07:48.720 --> 00:07:51.110
got by talking to 10 of my friends. But

00:07:51.120 --> 00:07:52.950
if each one of you actually comments

00:07:52.960 --> 00:07:55.270
down the people who are reading or

00:07:55.280 --> 00:07:56.869
watching this video will have so much

00:07:56.879 --> 00:07:58.469
more to [music] like go through and

00:07:58.479 --> 00:08:00.309
understand. Now the next question comes

00:08:00.319 --> 00:08:02.730
what exactly should we practice? Now if

00:08:02.740 --> 00:08:04.629
[music] everything is changing what is

00:08:04.639 --> 00:08:07.350
the constant one thing keep DSA in

00:08:07.360 --> 00:08:09.029
maintenance mode. What do I mean by

00:08:09.039 --> 00:08:10.590
that? You need to learn what DSA is.

00:08:10.600 --> 00:08:11.189
[music]

00:08:11.199 --> 00:08:13.110
You need to have basic idea of DSA

00:08:13.120 --> 00:08:15.510
because at least one of the rounds is

00:08:15.520 --> 00:08:17.140
still data structures and algorithms.

00:08:17.150 --> 00:08:17.749
[music]

00:08:17.759 --> 00:08:20.230
Just three problems a week, not 30. Do

00:08:20.240 --> 00:08:22.070
one lead code contest every [music] week

00:08:22.080 --> 00:08:23.589
that's it. Your goal should be

00:08:23.599 --> 00:08:25.270
understanding the pattern and not

00:08:25.280 --> 00:08:26.469
counting the number of problems [music]

00:08:26.479 --> 00:08:28.469
that you have solved. Second is review

00:08:28.479 --> 00:08:30.710
AI code before you actually run it. Pick

00:08:30.720 --> 00:08:32.469
a small issue which is there in an

00:08:32.479 --> 00:08:34.310
open-source code. Set it up on your

00:08:34.320 --> 00:08:36.310
local laptop. Understand [music] how the

00:08:36.320 --> 00:08:39.029
overall system actually works and then

00:08:39.039 --> 00:08:40.949
try to solve that issue on your own.

00:08:40.959 --> 00:08:42.870
Even if you're giving an AI agent the

00:08:42.880 --> 00:08:44.870
task to do that, understand the

00:08:44.880 --> 00:08:46.870
workflow. Why [music] is it happening?

00:08:46.880 --> 00:08:48.150
What is happening? If you change

00:08:48.160 --> 00:08:50.150
something, how will it affect the

00:08:50.160 --> 00:08:52.070
overall codebase? These are the things

00:08:52.080 --> 00:08:53.821
that you need to understand. Now you

00:08:53.831 --> 00:08:55.030
[music] need to have the systems

00:08:55.040 --> 00:08:57.190
thinking. Third is connected to this.

00:08:57.200 --> 00:08:58.949
Explain a code base out [music] loud.

00:08:58.959 --> 00:09:00.550
Once a week, open a repo that you have

00:09:00.560 --> 00:09:02.150
never seen in your life. Give yourself

00:09:02.160 --> 00:09:03.646
30 minutes to understand what the repo

00:09:03.656 --> 00:09:06.230
[music] is about, what exactly is the

00:09:06.240 --> 00:09:07.750
problem they are solving, how the whole

00:09:07.760 --> 00:09:09.750
architecture [music] is and then explain

00:09:09.760 --> 00:09:11.910
it to a friend or just create a video

00:09:11.920 --> 00:09:14.150
about it. This will help you comprehend

00:09:14.160 --> 00:09:16.630
the code and also you'll be able to

00:09:16.640 --> 00:09:17.750
learn another skill which is

00:09:17.760 --> 00:09:19.269
communications [music] which is one of

00:09:19.279 --> 00:09:22.630
the most important skills in 2027. Now

00:09:22.640 --> 00:09:24.310
your goal should not be [music] solving

00:09:24.320 --> 00:09:26.310
a like number of problems or learning

00:09:26.320 --> 00:09:28.949
new technologies. Your goal should be

00:09:28.959 --> 00:09:31.829
how you can make AI your teammate. How

00:09:31.839 --> 00:09:33.990
you can understand unknown code bases.

00:09:34.000 --> 00:09:35.670
And when I say unknown code bases, I

00:09:35.680 --> 00:09:37.829
don't mean how you can read the code.

00:09:37.839 --> 00:09:39.670
Whatever programming language there is,

00:09:39.680 --> 00:09:41.590
it follows a very basic structure. You

00:09:41.600 --> 00:09:42.230
can [music]

00:09:42.240 --> 00:09:45.269
watch a very basic tutorial or read the

00:09:45.279 --> 00:09:47.030
documentation to understand how

00:09:47.040 --> 00:09:48.310
something is written and [music]

00:09:48.320 --> 00:09:50.150
everything is transferable. You just

00:09:50.160 --> 00:09:51.590
need to understand how functions are

00:09:51.600 --> 00:09:53.190
written, how loops are written, how if

00:09:53.200 --> 00:09:54.310
else statements are written, how

00:09:54.320 --> 00:09:57.030
variable is like [music] created. Once

00:09:57.040 --> 00:09:59.110
you have all these basic information,

00:09:59.120 --> 00:10:01.590
you can actually understand the code,

00:10:01.600 --> 00:10:03.350
not write it but understand what is

00:10:03.360 --> 00:10:05.509
written basics [music] of it for sure or

00:10:05.519 --> 00:10:07.590
you can even use AI to like understand

00:10:07.600 --> 00:10:09.590
it, convert it into a language that you

00:10:09.600 --> 00:10:11.350
understand [music] or give you a basic

00:10:11.360 --> 00:10:13.590
pseudo code of the same thing. Next are

00:10:13.600 --> 00:10:15.350
few things that I've been talking about.

00:10:15.360 --> 00:10:16.630
First, you need to be good at

00:10:16.640 --> 00:10:18.470
communication skills. Improve your

00:10:18.480 --> 00:10:19.990
communication. And the only way to do

00:10:20.000 --> 00:10:22.550
that right now is either going and

00:10:22.560 --> 00:10:24.069
talking to random people, [music] going

00:10:24.079 --> 00:10:26.630
to networking events or creating videos.

00:10:26.640 --> 00:10:28.870
If you are someone who is camera shy,

00:10:28.880 --> 00:10:30.710
get in front of the camera, get in front

00:10:30.720 --> 00:10:33.829
of the people and try [music] to speak.

00:10:33.839 --> 00:10:36.710
That is the only way to actually get

00:10:36.720 --> 00:10:39.590
better at communications. Second, get

00:10:39.600 --> 00:10:41.590
better at articulation. I've talked

00:10:41.600 --> 00:10:44.069
about it so many times. You need to be

00:10:44.079 --> 00:10:46.630
able to speak out loud what you are

00:10:46.640 --> 00:10:48.310
thinking in your mind. And that is what

00:10:48.320 --> 00:10:51.190
articulation is. That means you need to

00:10:51.200 --> 00:10:52.790
be able to comprehend what you are

00:10:52.800 --> 00:10:54.790
thinking. Convert that into simple

00:10:54.800 --> 00:10:56.790
language so that even AI or someone

00:10:56.800 --> 00:10:58.150
around you can understand [music] the

00:10:58.160 --> 00:11:00.310
same. And the last one is increasing

00:11:00.320 --> 00:11:02.230
your luck surface area. By increasing

00:11:02.240 --> 00:11:04.310
your luck surface area, it means meeting

00:11:04.320 --> 00:11:06.069
more people, take more shots, going to

00:11:06.079 --> 00:11:07.670
more networking events. By networking

00:11:07.680 --> 00:11:09.430
events, I don't mean you need to [music]

00:11:09.440 --> 00:11:11.670
go to random meetups. Go to targeted

00:11:11.680 --> 00:11:13.992
events or just book calls with people.

00:11:14.002 --> 00:11:17.030
[music] Uh try to DM them on LinkedIn.

00:11:17.040 --> 00:11:19.269
Don't bombard them. First understand

00:11:19.279 --> 00:11:21.430
what the person is, how you can help

00:11:21.440 --> 00:11:23.110
them or they can help them and then try

00:11:23.120 --> 00:11:24.710
to have a conversation. There are so

00:11:24.720 --> 00:11:26.389
many good people who will give you 15 20

00:11:26.399 --> 00:11:28.310
minutes of their day if you are clueless

00:11:28.320 --> 00:11:30.630
that might even convert into a job that

00:11:30.640 --> 00:11:33.190
you are looking for. So I hope this

00:11:33.200 --> 00:11:34.630
video was helpful. You were able to

00:11:34.640 --> 00:11:36.949
understand why DSA or need code [music]

00:11:36.959 --> 00:11:38.310
is not the thing that you should do in

00:11:38.320 --> 00:11:40.870
2027. What is the thing you need to do

00:11:40.880 --> 00:11:43.110
now and [music] how the whole coding

00:11:43.120 --> 00:11:44.870
interview process is changing. Thank you

00:11:44.880 --> 00:11:46.389
so much for watching this video. I hope

00:11:46.399 --> 00:11:47.990
you liked it. See you in the next one.

00:11:48.000 --> 00:11:50.560
Bye.
`

const response = await semanticTimestampChunker(vttFile);
console.log(response);