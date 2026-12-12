# TrenoReader

The offline browser bundle uses the unmodified Mediabunny 1.66.7 source
(https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.7.tgz).
See reader.LICENSE for the Mozilla Public License 2.0.

Rebuild in an empty directory and copy reader.js and reader.LICENSE into vendor.

```sh
npm install --ignore-scripts --no-audit mediabunny@1.66.7 esbuild@0.28.2
echo "export {Input,BlobSource,MP4,QTFF,MATROSKA,VideoSampleSink,EncodedPacketSink} from 'mediabunny'" > reader.js
./node_modules/.bin/esbuild reader.js --bundle --platform=browser --target=chrome90 --format=iife --global-name=TrenoReader --minify --banner:js='/* Mediabunny 1.66.7, MPL-2.0. Source: https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.7.tgz */' --outfile=dist/reader.js
cp node_modules/mediabunny/LICENSE dist/reader.LICENSE
```
