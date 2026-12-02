# Midnight Toast Recipe Contest

A tiny, dependency-free recipe engine for the Midnight Toast Recipe Contest.

## Run

```sh
node /bot/main.ts
```

No arguments are required. The program reads `recipe.txt` from the input
directory (`/input`, or the directory named by `$MAKEFUN_INPUT_DIR`) and writes
`result.txt` into the output directory (`/output`, or the directory named by
`$MAKEFUN_OUTPUT_DIR`).

## Input format

`recipe.txt` is a simple `key=value` file:

```
name=midnight-toast
version=1
bread=rye:60
butter=butter:10
topping=sea-salt:2,thyme:1
seconds=90
heat=180
```

Unknown keys are ignored. Missing values fall back to the defaults shown above.

## Output

`result.txt` contains the baked toast's recipe, level, timing, weight and
note. The output is deterministic: the same input always produces the same
bytes.

## License

MIT. See `LICENSE`.
