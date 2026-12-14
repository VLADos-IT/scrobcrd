const EQ_TIMINGS = [
    ['.74s', '-.1s'], ['.92s', '-.5s'], ['1.1s', '-.3s'],
    ['.82s', '-.7s'], ['1.28s', '-.2s'], ['1s', '-.9s']
];

const equalizer = EQ_TIMINGS
    .map(([time, delay], i) => `.live .e${i}{animation:eq ${time} ease-in-out ${delay} infinite alternate}`)
    .join('');

const MOTION = `
.in{animation:rise .55s cubic-bezier(.22,.61,.36,1) backwards}
@keyframes rise{from{opacity:0;transform:translateY(5px)}}
.eq{transform-box:fill-box;transform-origin:50% 100%}
${equalizer}
@keyframes eq{from{transform:scaleY(.22)}to{transform:scaleY(1)}}
.live .steps .eq{animation-timing-function:steps(4,end)}
.live .sweep{animation:sweep 2s linear infinite}
.live .sweep-fast{animation:sweep 1.4s linear infinite}
@keyframes sweep{to{transform:translateX(-20px)}}
@keyframes sweep-zig{to{transform:translateX(-32px)}}
.live .sweep-zig{animation:sweep-zig 1.6s linear infinite}
.live .ping{transform-box:fill-box;transform-origin:center;animation:ping 2.2s cubic-bezier(.2,.6,.3,1) infinite}
@keyframes ping{0%{opacity:.75;transform:scale(1)}80%,100%{opacity:0;transform:scale(1.14)}}
.live .dot-ping{transform-box:fill-box;transform-origin:center;animation:dot 1.8s cubic-bezier(.4,0,.6,1) infinite}
@keyframes dot{0%{opacity:.6;transform:scale(1)}100%{opacity:0;transform:scale(2.8)}}
.live .blink{animation:blink 1.05s step-end infinite}
@keyframes blink{50%{opacity:0}}
.live .breathe{animation:breathe 2.6s ease-in-out infinite}
@keyframes breathe{50%{opacity:.55}}
.mv{display:none}
@media (prefers-reduced-motion:no-preference){.mv{display:inline}.st{display:none}}
@media (prefers-reduced-motion:reduce){.in,.live *{animation:none!important}}
`.replace(/\n/g, '');

module.exports = { MOTION };
