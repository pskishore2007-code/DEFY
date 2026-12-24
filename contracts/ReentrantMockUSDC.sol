// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @dev Callback-enabled token used only to exercise CampusCred reentrancy guards in tests.
contract ReentrantMockUSDC is ERC20 {
    address public callbackTarget;
    bytes public callbackData;
    bool public callbackArmed;
    bool public callbackAttempted;
    bool public callbackSucceeded;

    constructor() ERC20("Reentrant Test USD", "rUSDC") {}

    function decimals() public pure override returns (uint8) { return 6; }
    function faucet(uint256 amount) external { _mint(msg.sender, amount); }
    function configureCallback(address target, bytes calldata data) external {
        callbackTarget = target;
        callbackData = data;
        callbackArmed = true;
        callbackAttempted = false;
        callbackSucceeded = false;
    }

    function _update(address from, address to, uint256 value) internal override {
        super._update(from, to, value);
        if (callbackArmed && from != address(0)) {
            callbackArmed = false;
            callbackAttempted = true;
            (callbackSucceeded, ) = callbackTarget.call(callbackData);
        }
    }
}
