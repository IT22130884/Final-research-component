# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""Rule-based patch recommendation engine for Solidity vulnerabilities."""

from __future__ import annotations

import difflib
import re
from typing import Dict, List


class PatchEngine:
    """Provide rule-based patch templates for known smart contract vulnerabilities."""

    def recommend_patch(self, contract_code: str, vulnerability_type: str) -> Dict[str, object]:
        """Recommend a patch snippet and explanation for a vulnerability type.

        Args:
            contract_code: Solidity source code suspected to be vulnerable.
            vulnerability_type: Vulnerability label from upstream detector.

        Returns:
            A dictionary containing the vulnerability, original and patched snippets,
            references, and a detailed explanation.
        """
        normalized = self._normalize_vulnerability(vulnerability_type)

        if normalized == "reentrancy":
            patch = self._patch_reentrancy(contract_code)
        elif normalized == "integer_overflow":
            patch = self._patch_integer_overflow(contract_code)
        elif normalized == "delegatecall":
            patch = self._patch_delegatecall(contract_code)
        elif normalized == "timestamp_dependency":
            patch = self._patch_timestamp_dependency(contract_code)
        else:
            patch = {
                "original_snippet": contract_code[:400],
                "patched_snippet": contract_code[:400],
                "references": ["SWC Registry"],
                "explanation": "No rule-based template exists for this vulnerability type yet.",
            }

        patch["vulnerability_type"] = vulnerability_type
        return patch

    def _normalize_vulnerability(self, vulnerability_type: str) -> str:
        """Normalize vulnerability names from API inputs to internal labels."""
        value = (vulnerability_type or "").strip().lower()
        mapping = {
            "dangerous_delegatecall": "delegatecall",
            "delegatecall": "delegatecall",
        }
        return mapping.get(value, value)

    def _extract_context(self, contract_code: str, needle_regex: str, radius: int = 3) -> str:
        """Extract surrounding lines around the first regex match for readable snippets."""
        lines = contract_code.splitlines()
        for idx, line in enumerate(lines):
            if re.search(needle_regex, line):
                start = max(0, idx - radius)
                end = min(len(lines), idx + radius + 1)
                return "\n".join(lines[start:end])
        return contract_code[:600]

    def _build_diff(self, original: str, patched: str) -> str:
        """Build a compact unified diff view between original and patched snippets."""
        diff_lines: List[str] = list(
            difflib.unified_diff(
                original.splitlines(),
                patched.splitlines(),
                fromfile="before.sol",
                tofile="after.sol",
                lineterm="",
            )
        )
        return "\n".join(diff_lines) if diff_lines else "No line-level diff generated."

    def _patch_reentrancy(self, contract_code: str) -> Dict[str, object]:
        """Return a patch template applying Checks-Effects-Interactions and ReentrancyGuard."""
        original_snippet = self._extract_context(contract_code, r"\.call\{|transfer\(|send\(")
        patched_snippet = (
            "import \"@openzeppelin/contracts/security/ReentrancyGuard.sol\";\n\n"
            "contract Vault is ReentrancyGuard {\n"
            "    mapping(address => uint256) private balances;\n\n"
            "    function withdraw(uint256 amount) external nonReentrant {\n"
            "        require(balances[msg.sender] >= amount, \"Insufficient balance\");\n"
            "        // Effects first\n"
            "        balances[msg.sender] -= amount;\n"
            "        // Interactions last\n"
            "        (bool ok, ) = payable(msg.sender).call{value: amount}(\"\");\n"
            "        require(ok, \"Transfer failed\");\n"
            "    }\n"
            "}"
        )
        diff = self._build_diff(original_snippet, patched_snippet)
        explanation = (
            "Detected an external value transfer pattern that can run before state updates. "
            "The patch applies Checks-Effects-Interactions and adds OpenZeppelin ReentrancyGuard.\n\n"
            "Before/After Diff:\n"
            f"{diff}"
        )
        return {
            "original_snippet": original_snippet,
            "patched_snippet": patched_snippet,
            "explanation": explanation,
            "references": ["SWC-107", "OpenZeppelin ReentrancyGuard docs"],
        }

    def _patch_integer_overflow(self, contract_code: str) -> Dict[str, object]:
        """Return a patch template replacing unsafe arithmetic usage."""
        original_snippet = self._extract_context(contract_code, r"=\s*[^;]*[+\-*][^;]*;")
        patched_snippet = (
            "// Solidity ^0.8.0 recommended: overflow checks are built-in\n"
            "pragma solidity ^0.8.20;\n\n"
            "// Exact line replacement example:\n"
            "// totalSupply = totalSupply + mintedAmount;\n"
            "// becomes\n"
            "totalSupply += mintedAmount;\n\n"
            "// If legacy compiler is required, use SafeMath:\n"
            "// using SafeMath for uint256;\n"
            "// totalSupply = totalSupply.add(mintedAmount);"
        )
        diff = self._build_diff(original_snippet, patched_snippet)
        explanation = (
            "Detected arithmetic operations that may overflow/underflow in older Solidity versions. "
            "Use Solidity ^0.8.0 checks or SafeMath for legacy code.\n\n"
            "Exact line replacement is included in the patch snippet.\n\n"
            "Before/After Diff:\n"
            f"{diff}"
        )
        return {
            "original_snippet": original_snippet,
            "patched_snippet": patched_snippet,
            "explanation": explanation,
            "references": ["SWC-101", "Solidity 0.8.0 changelog", "OpenZeppelin SafeMath docs"],
        }

    def _patch_delegatecall(self, contract_code: str) -> Dict[str, object]:
        """Return a patch template for dangerous delegatecall usage."""
        original_snippet = self._extract_context(contract_code, r"delegatecall")
        patched_snippet = (
            "address public implementation;\n"
            "mapping(address => bool) private isWhitelistedCaller;\n\n"
            "modifier onlyWhitelisted() {\n"
            "    require(isWhitelistedCaller[msg.sender], \"Caller not approved\");\n"
            "    _;\n"
            "}\n\n"
            "function execute(bytes calldata data) external onlyWhitelisted returns (bytes memory) {\n"
            "    require(implementation != address(0), \"Implementation not set\");\n"
            "    (bool ok, bytes memory result) = implementation.delegatecall(data);\n"
            "    require(ok, \"delegatecall failed\");\n"
            "    return result;\n"
            "}\n\n"
            "// Recommendation: adopt OpenZeppelin Transparent/UUPS Proxy patterns for upgrade safety."
        )
        diff = self._build_diff(original_snippet, patched_snippet)
        explanation = (
            "Detected unguarded delegatecall usage. The patch adds msg.sender whitelist checks and "
            "runtime validation before delegatecall execution.\n\n"
            "Before/After Diff:\n"
            f"{diff}"
        )
        return {
            "original_snippet": original_snippet,
            "patched_snippet": patched_snippet,
            "explanation": explanation,
            "references": ["SWC-112", "OpenZeppelin Proxy docs"],
        }

    def _patch_timestamp_dependency(self, contract_code: str) -> Dict[str, object]:
        """Return a patch template replacing fragile timestamp comparisons."""
        original_snippet = self._extract_context(contract_code, r"block\.timestamp")
        patched_snippet = (
            "// Replace exact timestamp dependence with block-based windows.\n"
            "// Approximation: 1 block ~= 12 seconds. Tolerance buffer ~= +/-15 seconds => 2 blocks.\n"
            "uint256 toleranceBlocks = 2;\n"
            "uint256 targetBlock = deploymentBlock + (delaySeconds / 12);\n"
            "if (block.number + toleranceBlocks >= targetBlock && block.number <= targetBlock + toleranceBlocks) {\n"
            "    executeAction();\n"
            "}"
        )
        diff = self._build_diff(original_snippet, patched_snippet)
        explanation = (
            "Detected block.timestamp dependent logic. Miners can influence timestamp slightly. "
            "The patch switches to block.number with a +/-15 second tolerance equivalent.\n\n"
            "Corrected conditional logic is included in the snippet.\n\n"
            "Before/After Diff:\n"
            f"{diff}"
        )
        return {
            "original_snippet": original_snippet,
            "patched_snippet": patched_snippet,
            "explanation": explanation,
            "references": ["SWC-116", "Solidity Security Considerations"],
        }
