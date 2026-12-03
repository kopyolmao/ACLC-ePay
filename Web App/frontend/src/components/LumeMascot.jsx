import { Mascot } from 'page-mascot';

function LumeMascot({ size = 144, label = 'LUMÉ companion', className = '' }) {
  return (
    <div className={className}>
      <Mascot
        directions="/mascots/lume-directions.webp"
        reactions="/mascots/lume-reactions.webp"
        size={size}
        label={label}
      />
    </div>
  );
}

export default LumeMascot;
