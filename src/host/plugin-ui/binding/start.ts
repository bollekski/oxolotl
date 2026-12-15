import { connect } from "../frame.ts";
import { editorTransport, type OrcaFrame } from "./frame.ts";

declare const orca: OrcaFrame;
connect(editorTransport(orca));
