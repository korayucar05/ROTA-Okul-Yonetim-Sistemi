const fs = require('fs');

let content = fs.readFileSync('src/components/DisciplineModule.tsx', 'utf8');

const committeeLogic = `
    let committeeMembersHTML = "";
    let baskanName = "";
    try {
      const saved = localStorage.getItem("school_committees");
      if (saved) {
        const committees = JSON.parse(saved);
        const disciplineCommittee = committees.find((c: any) => c.name.toLowerCase().includes("davranışlarını değerlendirme") || c.name.toLowerCase().includes("disiplin"));
        if (disciplineCommittee) {
          baskanName = disciplineCommittee.presidentName || "";
          
          if (!isTanik) {
            const activeMembers = disciplineCommittee.members.filter((m: any) => !m.role.toLowerCase().includes("yedek")).slice(0, 2);
            
            let signatures = activeMembers.map((m: any) => \`
              <div style="flex: 1;">
                <div style="font-weight: normal; font-size: 12pt; display: block;">Üye</div>
                <div style="font-weight: bold;">\${m.teacherName}</div>
                <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
              </div>
            \`);
            
            signatures.push(\`
              <div style="flex: 1;">
                <div style="font-weight: normal; font-size: 12pt; display: block;">Kurul Başkanı</div>
                <div style="font-weight: bold;">\${baskanName}</div>
                <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
              </div>
            \`);
            
            committeeMembersHTML = \`
              <div style="display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; font-family: Arial, sans-serif; font-size: 12pt; text-align: center; page-break-inside: avoid;">
                \${signatures.join('')}
              </div>
            \`;
          }
        }
      }
    } catch (e) {}

    if (!committeeMembersHTML && !isTanik) {
        committeeMembersHTML = \`
        <div style="display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Disiplin Kurulu Başkanı<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
        </div>
        \`;
    }
`;

// Inject before `if (isTanik) {` at around line 1200
const insertTarget = `    if (isTanik) {
      htmlContent = \`
      <div class="print-container" style="font-family: Arial, Helvetica, sans-serif; color: #000; padding: 25px 30px; line-height: 1.4; font-size: 12pt; max-width: 800px; margin: 0 auto; background: #fff; box-sizing: border-box; text-align: justify;">`;
content = content.replace(insertTarget, committeeLogic + "\n" + insertTarget);

// Replace tanik baskan HTML (around line 1245)
const tanikTarget = `        <!-- Disiplin Kurulu Başkanı Signature (Borderless and "2" row removed as requested) -->
        <div style="display: flex; justify-content: flex-end; margin-top: 25px; margin-bottom: 20px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="text-align: center; min-width: 200px;">
            Disiplin Kurulu Başkanı<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
        </div>`;
const tanikReplacement = `        <!-- Disiplin Kurulu Başkanı Signature (Borderless and "2" row removed as requested) -->
        <div style="display: flex; justify-content: flex-end; margin-top: 25px; margin-bottom: 20px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="text-align: center; min-width: 200px;">
            <div style="font-weight: normal; font-size: 12pt; display: block;">Disiplin Kurulu Başkanı</div>
            \${baskanName ? \`<div style="font-weight: bold;">\${baskanName}</div>\` : ""}
            <div style="font-weight: normal; font-size: 12pt; margin-top: 30px; display: block;">İmza</div>
          </div>
        </div>`;
content = content.replace(tanikTarget, tanikReplacement);

// Replace normal committee signatures HTML
const normalTarget = `        <!-- Committee Signatures (Eşit bölünmüş, çizgisiz) -->
        <div style="display: flex; justify-content: space-between; margin-top: 25px; margin-bottom: 25px; font-family: Arial, sans-serif; font-size: 12pt; font-weight: bold; text-align: center; page-break-inside: avoid;">
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Üye (Öğretmen)<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
          <div style="width: 33.33%;">
            Disiplin Kurulu Başkanı<br>
            <span style="font-weight: normal; font-size: 12pt; margin-top: 40px; display: block;">İmza</span>
          </div>
        </div>`;
const normalReplacement = `        <!-- Committee Signatures -->
        \${committeeMembersHTML}`;
content = content.replace(normalTarget, normalReplacement);

fs.writeFileSync('src/components/DisciplineModule.tsx', content);
