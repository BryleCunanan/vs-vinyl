const canvas = document.getElementById('screen') as HTMLCanvasElement;
canvas.width = 160;
canvas.height = 144;
const ctx = canvas.getContext('2d')!;
ctx.imageSmoothingEnabled = false;
ctx.fillStyle = '#b13e53';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.fillStyle = '#f4f4f4';
ctx.fillRect(4, 4, 8, 8);
